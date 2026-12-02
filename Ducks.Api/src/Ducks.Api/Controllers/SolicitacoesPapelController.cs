using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Ducks.Domain.Entities;
using Ducks.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Ducks.Api.Controllers;

/// <summary>
/// Pedido de mudança de perfil. O usuário pede (qualquer perfil logado) e o Administrador decide.
/// Arquivo novo: não altera nenhum outro. Copiar para src/Ducks.Api/Controllers.
/// </summary>
[Authorize]
[ApiController]
public class SolicitacoesPapelController(DucksDbContext context) : ControllerBase
{
    private static readonly string[] PapeisPermitidos = ["Estudante", "Curador", "Moderador", "Administrador"];

    private int? UsuarioLogado() =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    // ------------------------------------------------------------ do próprio usuário

    [HttpGet("api/conta/solicitacoes-papel")]
    public async Task<IActionResult> Minhas(CancellationToken ct)
    {
        if (UsuarioLogado() is not int usuarioId) return Unauthorized();
        var linhas = await context.Database.SqlQuery<SolicitacaoPapelRow>($@"
            SELECT s.SolicitacaoID, s.UsuarioID, u.NomeUsuario, u.Email, p.NomePapel AS PapelSolicitado,
                   s.Mensagem, s.Status, s.CriadoEm, s.DecididoEm
            FROM dbo.SolicitacoesPapel s
            JOIN dbo.Usuarios u ON u.UsuarioID = s.UsuarioID
            JOIN dbo.Papeis p ON p.PapelID = s.PapelID
            WHERE s.UsuarioID = {usuarioId}
            ORDER BY s.CriadoEm DESC").ToListAsync(ct);
        return Ok(linhas);
    }

    [HttpPost("api/conta/solicitacoes-papel")]
    public async Task<IActionResult> Solicitar([FromBody] SolicitarPapelDto dto, CancellationToken ct)
    {
        if (UsuarioLogado() is not int usuarioId) return Unauthorized();
        if (!PapeisPermitidos.Contains(dto.Papel))
            return BadRequest(new { message = "Perfil inválido." });

        var papelId = await context.Database
            .SqlQuery<int>($"SELECT TOP (1) PapelID AS [Value] FROM dbo.Papeis WHERE NomePapel = {dto.Papel}")
            .FirstOrDefaultAsync(ct);
        if (papelId == 0) return NotFound(new { message = "Perfil não encontrado." });

        var jaTem = await context.Database.SqlQuery<int>($@"
            SELECT COUNT(*) AS [Value] FROM dbo.UsuarioPapeis WHERE UsuarioID = {usuarioId} AND PapelID = {papelId}")
            .SingleAsync(ct) > 0;
        if (jaTem) return Conflict(new { message = "Você já tem este perfil." });

        var pendente = await context.Database.SqlQuery<int>($@"
            SELECT COUNT(*) AS [Value] FROM dbo.SolicitacoesPapel WHERE UsuarioID = {usuarioId} AND Status = N'PENDENTE'")
            .SingleAsync(ct) > 0;
        if (pendente) return Conflict(new { message = "Você já tem um pedido aguardando análise." });

        var mensagem = string.IsNullOrWhiteSpace(dto.Mensagem) ? null : dto.Mensagem.Trim();
        await context.Database.ExecuteSqlInterpolatedAsync($@"
            INSERT INTO dbo.SolicitacoesPapel (UsuarioID, PapelID, Mensagem)
            VALUES ({usuarioId}, {papelId}, {mensagem})", ct);

        return StatusCode(StatusCodes.Status201Created, new { message = "Pedido enviado. Um administrador vai analisar." });
    }

    // ------------------------------------------------------------ do administrador

    [Authorize(Policy = "AdminOnly")]
    [HttpGet("api/admin/solicitacoes-papel")]
    public async Task<IActionResult> Listar([FromQuery] string? status, CancellationToken ct)
    {
        var filtro = string.IsNullOrWhiteSpace(status) ? "PENDENTE" : status.Trim().ToUpperInvariant();
        var linhas = await context.Database.SqlQuery<SolicitacaoPapelRow>($@"
            SELECT s.SolicitacaoID, s.UsuarioID, u.NomeUsuario, u.Email, p.NomePapel AS PapelSolicitado,
                   s.Mensagem, s.Status, s.CriadoEm, s.DecididoEm
            FROM dbo.SolicitacoesPapel s
            JOIN dbo.Usuarios u ON u.UsuarioID = s.UsuarioID
            JOIN dbo.Papeis p ON p.PapelID = s.PapelID
            WHERE s.Status = {filtro}
            ORDER BY s.CriadoEm DESC").ToListAsync(ct);
        return Ok(linhas);
    }

    [Authorize(Policy = "AdminOnly")]
    [HttpPost("api/admin/solicitacoes-papel/{id:int}/aprovar")]
    public Task<IActionResult> Aprovar(int id, CancellationToken ct) => Decidir(id, aprovar: true, ct);

    [Authorize(Policy = "AdminOnly")]
    [HttpPost("api/admin/solicitacoes-papel/{id:int}/rejeitar")]
    public Task<IActionResult> Rejeitar(int id, CancellationToken ct) => Decidir(id, aprovar: false, ct);

    private async Task<IActionResult> Decidir(int id, bool aprovar, CancellationToken ct)
    {
        if (UsuarioLogado() is not int adminId) return Unauthorized();

        var s = await context.Database.SqlQuery<SolicitacaoDecisaoRow>($@"
            SELECT SolicitacaoID, UsuarioID, PapelID, Status FROM dbo.SolicitacoesPapel WHERE SolicitacaoID = {id}")
            .FirstOrDefaultAsync(ct);
        if (s is null) return NotFound(new { message = "Pedido não encontrado." });
        if (s.Status != "PENDENTE") return Conflict(new { message = "Este pedido já foi decidido." });
        if (s.UsuarioID == adminId) return StatusCode(StatusCodes.Status403Forbidden, new { message = "Você não pode decidir o seu próprio pedido." });

        await using var transaction = await context.Database.BeginTransactionAsync(ct);
        if (aprovar)
        {
            // Mesma regra de "Alterar perfil" (AdminRolesController): o usuário passa a ter só este perfil.
            await context.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM dbo.UsuarioPapeis WHERE UsuarioID = {s.UsuarioID}", ct);
            await context.Database.ExecuteSqlInterpolatedAsync($@"
                INSERT INTO dbo.UsuarioPapeis (UsuarioID, PapelID, AtribuidoEm) VALUES ({s.UsuarioID}, {s.PapelID}, SYSUTCDATETIME())", ct);
        }
        var novoStatus = aprovar ? "APROVADA" : "REJEITADA";
        await context.Database.ExecuteSqlInterpolatedAsync($@"
            UPDATE dbo.SolicitacoesPapel
               SET Status = {novoStatus}, DecididoPorUsuarioID = {adminId}, DecididoEm = SYSUTCDATETIME()
             WHERE SolicitacaoID = {id}", ct);

        context.LogsAuditoria.Add(new LogAuditoria
        {
            UsuarioID = adminId,
            Acao = aprovar ? "SOLICITACAO_PAPEL_APROVADA" : "SOLICITACAO_PAPEL_REJEITADA",
            Detalhes = $"SolicitacaoID: {id}; UsuarioID: {s.UsuarioID}; PapelID: {s.PapelID}",
            CriadoEm = DateTime.UtcNow
        });
        await context.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return NoContent();
    }
}

public sealed class SolicitarPapelDto
{
    [Required] public string Papel { get; set; } = string.Empty;
    [MaxLength(500)] public string? Mensagem { get; set; }
}

public sealed class SolicitacaoPapelRow
{
    public int SolicitacaoID { get; set; }
    public int UsuarioID { get; set; }
    public string NomeUsuario { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PapelSolicitado { get; set; } = string.Empty;
    public string? Mensagem { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CriadoEm { get; set; }
    public DateTime? DecididoEm { get; set; }
}

public sealed class SolicitacaoDecisaoRow
{
    public int SolicitacaoID { get; set; }
    public int UsuarioID { get; set; }
    public int PapelID { get; set; }
    public string Status { get; set; } = string.Empty;
}

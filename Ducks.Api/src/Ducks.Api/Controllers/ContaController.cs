using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Ducks.Domain.Entities;
using Ducks.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Ducks.Api.Controllers;

/// <summary>Minha conta: dados, perfil, senha, conquistas, exportação e desativação.</summary>
[Authorize]
[ApiController]
[Route("api/conta")]
public sealed class ContaController(DucksDbContext context, IPasswordHasher<Usuario> hasher) : ControllerBase
{
    private int? UsuarioId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

    private Task<List<string>> PapeisAsync(int usuarioId, CancellationToken ct) =>
        context.Database.SqlQuery<string>(
            $"SELECT p.NomePapel AS [Value] FROM dbo.UsuarioPapeis up INNER JOIN dbo.Papeis p ON p.PapelID = up.PapelID WHERE up.UsuarioID = {usuarioId}")
            .ToListAsync(ct);

    private async Task RevogarSessoesAsync(int usuarioId, CancellationToken ct)
    {
        var agora = DateTime.UtcNow;
        var tokens = await context.RefreshTokens.Where(t => t.UsuarioID == usuarioId && t.RevogadoEm == null).ToListAsync(ct);
        foreach (var token in tokens) token.RevogadoEm = agora;
    }

    [HttpGet]
    public async Task<IActionResult> Obter(CancellationToken ct)
    {
        if (UsuarioId is not int id) return Unauthorized();
        var usuario = await context.Usuarios.AsNoTracking().FirstOrDefaultAsync(u => u.UsuarioID == id, ct);
        if (usuario is null) return NotFound();
        var xp = await context.XPUsuarios.AsNoTracking().FirstOrDefaultAsync(x => x.UsuarioID == id, ct);
        return Ok(new
        {
            usuarioID = usuario.UsuarioID,
            nomeUsuario = usuario.NomeUsuario,
            email = usuario.Email,
            papeis = await PapeisAsync(id, ct),
            criadoEm = usuario.CriadoEm,
            totalXP = xp?.TotalXP ?? 0,
            nivelAtualID = xp?.NivelAtualID ?? 1
        });
    }

    [HttpPut("perfil")]
    public async Task<IActionResult> AtualizarPerfil([FromBody] AtualizarPerfilDto dto, CancellationToken ct)
    {
        if (UsuarioId is not int id) return Unauthorized();
        var usuario = await context.Usuarios.FirstOrDefaultAsync(u => u.UsuarioID == id, ct);
        if (usuario is null) return NotFound();
        usuario.NomeUsuario = dto.NomeUsuario.Trim();
        usuario.AtualizadoEm = DateTime.UtcNow;
        await context.SaveChangesAsync(ct);
        return Ok(new { nomeUsuario = usuario.NomeUsuario });
    }

    [HttpPut("senha")]
    public async Task<IActionResult> TrocarSenha([FromBody] TrocarSenhaDto dto, CancellationToken ct)
    {
        if (UsuarioId is not int id) return Unauthorized();
        var usuario = await context.Usuarios.FirstOrDefaultAsync(u => u.UsuarioID == id, ct);
        if (usuario is null) return NotFound();
        if (hasher.VerifyHashedPassword(usuario, usuario.SenhaHash, dto.SenhaAtual) == PasswordVerificationResult.Failed)
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "Senha incorreta", detail: "A senha atual não confere.");
        usuario.SenhaHash = hasher.HashPassword(usuario, dto.NovaSenha);
        usuario.SenhaAlteradaEm = DateTime.UtcNow;
        usuario.AtualizadoEm = DateTime.UtcNow;
        await RevogarSessoesAsync(id, ct);
        await context.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("conquistas")]
    public async Task<IActionResult> Conquistas(CancellationToken ct)
    {
        if (UsuarioId is not int id) return Unauthorized();
        var ganhas = await context.UsuariosConquistas.AsNoTracking()
            .Where(u => u.UsuarioID == id).ToDictionaryAsync(u => u.ConquistaID, u => u.ConquistadaEm, ct);
        var catalogo = await context.Conquistas.AsNoTracking().Where(c => c.Ativa).OrderBy(c => c.XPNecessario).ThenBy(c => c.ConquistaID).ToListAsync(ct);
        return Ok(catalogo.Select(c => new
        {
            conquistaID = c.ConquistaID,
            nome = c.Nome,
            descricao = c.Descricao,
            xpNecessario = c.XPNecessario,
            conquistadaEm = ganhas.TryGetValue(c.ConquistaID, out var data) ? (DateTime?)data : null
        }));
    }

    [HttpGet("meus-dados")]
    public async Task<IActionResult> MeusDados(CancellationToken ct)
    {
        if (UsuarioId is not int id) return Unauthorized();
        var usuario = await context.Usuarios.AsNoTracking().FirstOrDefaultAsync(u => u.UsuarioID == id, ct);
        if (usuario is null) return NotFound();
        var xp = await context.XPUsuarios.AsNoTracking().FirstOrDefaultAsync(x => x.UsuarioID == id, ct);
        return Ok(new
        {
            geradoEm = DateTime.UtcNow,
            usuario = new { usuario.UsuarioID, usuario.NomeUsuario, usuario.Email, usuario.EstaAtivo, usuario.CriadoEm },
            papeis = await PapeisAsync(id, ct),
            xp = new { totalXP = xp?.TotalXP ?? 0, nivelAtualID = xp?.NivelAtualID ?? 1 },
            historicoXP = await context.HistoricoXPs.AsNoTracking().Where(h => h.UsuarioID == id)
                .OrderByDescending(h => h.CriadoEm).Select(h => new { h.QuantidadeXP, h.Motivo, h.CriadoEm }).ToListAsync(ct),
            matriculas = await context.UsuarioTrilhas.AsNoTracking().Where(m => m.UsuarioID == id)
                .Select(m => new { m.TrilhaID, m.Status, m.ProgressoPercentual, m.InscritoEm, m.ConcluidoEm }).ToListAsync(ct),
            tentativas = await context.ProvasUsuario.AsNoTracking().Where(p => p.UsuarioID == id)
                .Select(p => new { p.ProvaID, p.Status, p.NotaPercentual, p.XPGanho, p.IniciadoEm, p.ConcluidoEm }).ToListAsync(ct),
            conquistas = await context.UsuariosConquistas.AsNoTracking().Where(u => u.UsuarioID == id)
                .Select(u => new { u.ConquistaID, u.ConquistadaEm }).ToListAsync(ct)
        });
    }

    [HttpPost("desativar")]
    public async Task<IActionResult> Desativar([FromBody] DesativarContaDto dto, CancellationToken ct)
    {
        if (UsuarioId is not int id) return Unauthorized();
        var usuario = await context.Usuarios.FirstOrDefaultAsync(u => u.UsuarioID == id, ct);
        if (usuario is null) return NotFound();
        if (hasher.VerifyHashedPassword(usuario, usuario.SenhaHash, dto.Senha) == PasswordVerificationResult.Failed)
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "Senha incorreta", detail: "A senha informada não confere.");
        usuario.EstaAtivo = false;
        usuario.AtualizadoEm = DateTime.UtcNow;
        await RevogarSessoesAsync(id, ct);
        await context.SaveChangesAsync(ct);
        return NoContent();
    }
}

public sealed class AtualizarPerfilDto
{
    [Required, StringLength(100, MinimumLength = 3)] public string NomeUsuario { get; set; } = string.Empty;
}

public sealed class TrocarSenhaDto
{
    [Required] public string SenhaAtual { get; set; } = string.Empty;
    [Required, StringLength(128, MinimumLength = 8)] public string NovaSenha { get; set; } = string.Empty;
}

public sealed class DesativarContaDto
{
    [Required] public string Senha { get; set; } = string.Empty;
}

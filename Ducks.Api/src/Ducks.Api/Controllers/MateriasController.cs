using System.ComponentModel.DataAnnotations;
using Ducks.Domain.Entities;
using Ducks.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Ducks.Api.Controllers;

/// <summary>Matérias (categorias das trilhas): leitura para todos os usuários logados; gestão para Administrador e Curador.</summary>
[Authorize]
[ApiController]
public sealed class MateriasController(DucksDbContext context) : ControllerBase
{
    private IQueryable<MateriaResposta> Consulta() => context.Materias.AsNoTracking()
        .Select(m => new MateriaResposta
        {
            MateriaID = m.MateriaID,
            NomeMateria = m.NomeMateria,
            Descricao = m.Descricao,
            TotalTrilhas = context.TrilhasAprendizagem.Count(t => t.MateriaID == m.MateriaID)
        });

    private Task<MateriaResposta> ProjetarAsync(int id, CancellationToken ct) =>
        Consulta().Where(m => m.MateriaID == id).FirstAsync(ct);

    [HttpGet("api/educacional/materias")]
    public async Task<IActionResult> Listar(CancellationToken ct) => Ok(await Consulta().OrderBy(m => m.NomeMateria).ToListAsync(ct));

    [Authorize(Policy = "ContentManagement")]
    [HttpGet("api/admin/content/materias")]
    public async Task<IActionResult> ListarGestao(CancellationToken ct) => Ok(await Consulta().OrderBy(m => m.NomeMateria).ToListAsync(ct));

    [Authorize(Policy = "ContentManagement")]
    [HttpPost("api/admin/content/materias")]
    public async Task<IActionResult> Criar([FromBody] MateriaDto dto, CancellationToken ct)
    {
        var nome = dto.NomeMateria.Trim();
        if (await context.Materias.AnyAsync(m => m.NomeMateria == nome, ct))
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "Conflito", detail: "Já existe uma matéria com esse nome.");
        var materia = new Materia { NomeMateria = nome, Descricao = string.IsNullOrWhiteSpace(dto.Descricao) ? null : dto.Descricao.Trim() };
        context.Materias.Add(materia);
        await context.SaveChangesAsync(ct);
        return Ok(await ProjetarAsync(materia.MateriaID, ct));
    }

    [Authorize(Policy = "ContentManagement")]
    [HttpPut("api/admin/content/materias/{id:int}")]
    public async Task<IActionResult> Atualizar(int id, [FromBody] MateriaDto dto, CancellationToken ct)
    {
        var materia = await context.Materias.FirstOrDefaultAsync(m => m.MateriaID == id, ct);
        if (materia is null) return NotFound();
        var nome = dto.NomeMateria.Trim();
        if (await context.Materias.AnyAsync(m => m.NomeMateria == nome && m.MateriaID != id, ct))
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "Conflito", detail: "Já existe uma matéria com esse nome.");
        materia.NomeMateria = nome;
        materia.Descricao = string.IsNullOrWhiteSpace(dto.Descricao) ? null : dto.Descricao.Trim();
        await context.SaveChangesAsync(ct);
        return Ok(await ProjetarAsync(id, ct));
    }

    [Authorize(Policy = "ContentManagement")]
    [HttpDelete("api/admin/content/materias/{id:int}")]
    public async Task<IActionResult> Excluir(int id, CancellationToken ct)
    {
        var materia = await context.Materias.FirstOrDefaultAsync(m => m.MateriaID == id, ct);
        if (materia is null) return NotFound();
        if (await context.TrilhasAprendizagem.AnyAsync(t => t.MateriaID == id, ct))
            return Problem(statusCode: StatusCodes.Status409Conflict, title: "Conflito", detail: "Esta matéria tem trilhas vinculadas e não pode ser excluída.");
        context.Materias.Remove(materia);
        await context.SaveChangesAsync(ct); // se houver questões/simulados vinculados, o banco recusa e a API devolve 409
        return NoContent();
    }
}

public sealed class MateriaDto
{
    [Required, StringLength(100, MinimumLength = 2)] public string NomeMateria { get; set; } = string.Empty;
    [StringLength(500)] public string? Descricao { get; set; }
}

public sealed class MateriaResposta
{
    public int MateriaID { get; set; }
    public string NomeMateria { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public int TotalTrilhas { get; set; }
}

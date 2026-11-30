namespace Ducks.Domain.Entities;

public sealed class Materia
{
    public int MateriaID { get; set; }
    public string NomeMateria { get; set; } = string.Empty;
    public string? Descricao { get; set; }
}

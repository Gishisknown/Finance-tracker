namespace FinanceTracker.Api.Models;

public sealed class Category
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Icon { get; set; }
    public required string Color { get; set; }
    public List<Transaction> Transactions { get; set; } = [];
}

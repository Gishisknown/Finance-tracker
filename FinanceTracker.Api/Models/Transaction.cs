namespace FinanceTracker.Api.Models;

public sealed class Transaction
{
    public int Id { get; set; }
    public decimal Amount { get; set; }
    public required string Description { get; set; }
    public required string Type { get; set; }
    public DateOnly Date { get; set; }
    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;
}

using FinanceTracker.Api.Data;
using FinanceTracker.Api.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("FinanceTracker") ?? "Data Source=finance-tracker.db";

builder.Services.AddDbContext<FinanceDbContext>(options => options.UseSqlite(connectionString));
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();
app.UseCors();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<FinanceDbContext>();
    await db.Database.EnsureCreatedAsync();
    if (!await db.Categories.AnyAsync())
    {
        db.Categories.AddRange(
            new Category { Name = "Housing", Icon = "⌂", Color = "#7665e8" },
            new Category { Name = "Food & drink", Icon = "◒", Color = "#f39b62" },
            new Category { Name = "Transport", Icon = "↗", Color = "#4daea0" },
            new Category { Name = "Shopping", Icon = "◇", Color = "#e27a91" },
            new Category { Name = "Utilities", Icon = "✳", Color = "#e5b84c" },
            new Category { Name = "Health", Icon = "+", Color = "#6295dd" },
            new Category { Name = "Entertainment", Icon = "♫", Color = "#ae78c7" },
            new Category { Name = "Salary", Icon = "↘", Color = "#47a982" },
            new Category { Name = "Other", Icon = "•••", Color = "#8992a3" });
        await db.SaveChangesAsync();
    }
}

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

app.MapGet("/api/categories", async (FinanceDbContext db) =>
    await db.Categories.OrderBy(c => c.Name).ToListAsync());

app.MapGet("/api/transactions", async (string? month, FinanceDbContext db) =>
{
    var query = db.Transactions.AsQueryable();
    if (!string.IsNullOrWhiteSpace(month) && DateOnly.TryParse($"{month}-01", out var start))
    {
        var nextMonth = start.AddMonths(1);
        query = query.Where(t => t.Date >= start && t.Date < nextMonth);
    }
    var transactions = await query.OrderByDescending(t => t.Date).ThenByDescending(t => t.Id)
        .Select(t => new TransactionResponse(
            t.Id, t.Amount, t.Description, t.Type, t.Date, t.CategoryId,
            new CategoryResponse(t.Category.Id, t.Category.Name, t.Category.Icon, t.Category.Color)))
        .ToListAsync();
    return Results.Ok(transactions);
});

app.MapPost("/api/transactions", async (CreateTransactionRequest request, FinanceDbContext db) =>
{
    if (request.Amount <= 0 || string.IsNullOrWhiteSpace(request.Description) || request.Description.Length > 120)
        return Results.BadRequest(new { message = "Enter a description and an amount greater than zero." });
    if (request.Type is not ("expense" or "income"))
        return Results.BadRequest(new { message = "Type must be expense or income." });
    if (!await db.Categories.AnyAsync(c => c.Id == request.CategoryId))
        return Results.BadRequest(new { message = "Choose a valid category." });

    var transaction = new Transaction
    {
        Amount = decimal.Round(request.Amount, 2),
        Description = request.Description.Trim(),
        Type = request.Type,
        Date = request.Date,
        CategoryId = request.CategoryId
    };
    db.Transactions.Add(transaction);
    await db.SaveChangesAsync();
    var created = await db.Transactions.Where(t => t.Id == transaction.Id)
        .Select(t => new TransactionResponse(
            t.Id, t.Amount, t.Description, t.Type, t.Date, t.CategoryId,
            new CategoryResponse(t.Category.Id, t.Category.Name, t.Category.Icon, t.Category.Color)))
        .SingleAsync();
    return Results.Created($"/api/transactions/{transaction.Id}", created);
});

app.MapDelete("/api/transactions/{id:int}", async (int id, FinanceDbContext db) =>
{
    var transaction = await db.Transactions.FindAsync(id);
    if (transaction is null) return Results.NotFound();
    db.Transactions.Remove(transaction);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

record CreateTransactionRequest(decimal Amount, string Description, string Type, DateOnly Date, int CategoryId);
record CategoryResponse(int Id, string Name, string Icon, string Color);
record TransactionResponse(int Id, decimal Amount, string Description, string Type, DateOnly Date, int CategoryId, CategoryResponse Category);

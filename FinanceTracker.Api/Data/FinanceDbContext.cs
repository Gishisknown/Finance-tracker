using FinanceTracker.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FinanceTracker.Api.Data;

public sealed class FinanceDbContext(DbContextOptions<FinanceDbContext> options) : DbContext(options)
{
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>().Property(c => c.Name).HasMaxLength(40).IsRequired();
        modelBuilder.Entity<Category>().Property(c => c.Color).HasMaxLength(16).IsRequired();
        modelBuilder.Entity<Transaction>().Property(t => t.Amount).HasPrecision(12, 2);
        modelBuilder.Entity<Transaction>().Property(t => t.Description).HasMaxLength(120).IsRequired();
        modelBuilder.Entity<Transaction>().Property(t => t.Type).HasMaxLength(10).IsRequired();
        modelBuilder.Entity<Transaction>().HasOne(t => t.Category).WithMany(c => c.Transactions)
            .HasForeignKey(t => t.CategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}

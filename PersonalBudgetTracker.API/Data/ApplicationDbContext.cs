using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using PersonalBudgetTracker.API.Models;

namespace PersonalBudgetTracker.API.Data
{
    public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Category> Categories { get; set; }

        public DbSet<Transaction> Transactions { get; set; }

        public DbSet<SavingsGoal> SavingsGoals { get; set; }

        public DbSet<GoalContribution> GoalContributions { get; set; }

        public DbSet<SavingsCircle> SavingsCircles { get; set; }

        public DbSet<CircleMember> CircleMembers { get; set; }

        public DbSet<CirclePayment> CirclePayments { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Transaction>(entity =>
            {
                // 3 خانات عشرية لأن الريال العماني = 1000 بيسة
                entity.Property(t => t.Amount).HasPrecision(18, 3);

                entity.Property(t => t.Type).HasMaxLength(20);
                entity.Property(t => t.Description).HasMaxLength(250);

                // nvarchar(450) نفس طول Id في AspNetUsers + Index لتسريع البحث حسب المستخدم
                entity.Property(t => t.UserId).HasMaxLength(450);
                entity.HasIndex(t => t.UserId);

                // Restrict: لا يُسمح بحذف تصنيف مرتبط بمعاملات (بدل الحذف المتسلسل)
                entity.HasOne(t => t.Category)
                      .WithMany()
                      .HasForeignKey(t => t.CategoryId)
                      .OnDelete(DeleteBehavior.Restrict);

                // كل معاملة يجب أن تتبع مستخدمًا موجودًا فعلًا
                entity.HasOne<ApplicationUser>()
                      .WithMany()
                      .HasForeignKey(t => t.UserId)
                      .OnDelete(DeleteBehavior.Restrict);

                // قاعدة البيانات تقبل Income أو Expense فقط
                entity.ToTable(tb => tb.HasCheckConstraint(
                    "CK_Transactions_Type", "[Type] IN ('Income', 'Expense')"));
            });

            modelBuilder.Entity<Category>(entity =>
            {
                entity.Property(c => c.Name).HasMaxLength(100);
                entity.Property(c => c.NameEn).HasMaxLength(100);
                entity.Property(c => c.Type).HasMaxLength(20);
                entity.Property(c => c.Icon).HasMaxLength(50).HasDefaultValue("🏷️");
                entity.Property(c => c.DefaultKey).HasMaxLength(50);

                entity.Property(c => c.UserId).HasMaxLength(450);
                entity.HasIndex(c => c.UserId);

                entity.HasOne<ApplicationUser>()
                      .WithMany()
                      .HasForeignKey(c => c.UserId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.ToTable(tb => tb.HasCheckConstraint(
                    "CK_Categories_Type", "[Type] IN ('Income', 'Expense')"));
            });

            modelBuilder.Entity<ApplicationUser>(entity =>
            {
                entity.Property(u => u.FullName).HasMaxLength(100);
                entity.Property(u => u.EmploymentStatus).HasMaxLength(20);
                entity.Property(u => u.CustomJobTitle).HasMaxLength(100);

                entity.ToTable(tb =>
                {
                    // المسمى الوظيفي: فارغ أو أحد الرموز السبعة فقط
                    tb.HasCheckConstraint("CK_AspNetUsers_EmploymentStatus",
                        "[EmploymentStatus] IS NULL OR [EmploymentStatus] IN " +
                        "('Employee', 'Retired', 'Freelancer', 'JobSeeker', 'Student', 'Homemaker', 'Other')");

                    tb.HasCheckConstraint("CK_AspNetUsers_Age",
                        "[Age] IS NULL OR [Age] BETWEEN 10 AND 120");
                });
            });

            modelBuilder.Entity<SavingsGoal>(entity =>
            {
                entity.Property(g => g.Name).HasMaxLength(100);
                entity.Property(g => g.Icon).HasMaxLength(50);
                entity.Property(g => g.DefaultKey).HasMaxLength(50);
                entity.Property(g => g.TargetAmount).HasPrecision(18, 3);
                entity.Property(g => g.TargetDate).HasColumnType("date");

                entity.Property(g => g.UserId).HasMaxLength(450);
                entity.HasIndex(g => g.UserId);

                entity.HasOne<ApplicationUser>()
                      .WithMany()
                      .HasForeignKey(g => g.UserId)
                      .OnDelete(DeleteBehavior.Restrict);

                // حذف الهدف يحذف سجل حركاته معه
                entity.HasMany(g => g.Contributions)
                      .WithOne(c => c.SavingsGoal)
                      .HasForeignKey(c => c.SavingsGoalId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.ToTable(tb => tb.HasCheckConstraint(
                    "CK_SavingsGoals_TargetAmount", "[TargetAmount] > 0"));
            });

            modelBuilder.Entity<GoalContribution>(entity =>
            {
                entity.Property(c => c.Amount).HasPrecision(18, 3);
                entity.Property(c => c.Date).HasColumnType("date");
                entity.Property(c => c.Note).HasMaxLength(250);

                entity.ToTable(tb => tb.HasCheckConstraint(
                    "CK_GoalContributions_Amount", "[Amount] <> 0"));
            });

            modelBuilder.Entity<SavingsCircle>(entity =>
            {
                entity.Property(c => c.Name).HasMaxLength(100);
                entity.Property(c => c.MonthlyAmount).HasPrecision(18, 3);
                entity.Property(c => c.StartMonth).HasColumnType("date");

                entity.Property(c => c.UserId).HasMaxLength(450);
                entity.HasIndex(c => c.UserId);

                entity.HasOne<ApplicationUser>()
                      .WithMany()
                      .HasForeignKey(c => c.UserId)
                      .OnDelete(DeleteBehavior.Restrict);

                // حذف الجمعية يحذف أعضاءها (ودفعاتهم)
                entity.HasMany(c => c.Members)
                      .WithOne(m => m.SavingsCircle)
                      .HasForeignKey(m => m.SavingsCircleId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.ToTable(tb =>
                {
                    tb.HasCheckConstraint("CK_SavingsCircles_MonthlyAmount", "[MonthlyAmount] > 0");
                    tb.HasCheckConstraint("CK_SavingsCircles_PaymentDueDay", "[PaymentDueDay] BETWEEN 1 AND 28");
                    tb.HasCheckConstraint("CK_SavingsCircles_GracePeriodDays", "[GracePeriodDays] BETWEEN 0 AND 30");
                });
            });

            modelBuilder.Entity<CircleMember>(entity =>
            {
                entity.Property(m => m.Name).HasMaxLength(100);
                entity.Property(m => m.PhoneNumber).HasMaxLength(20);
                entity.Property(m => m.PayoutReceivedDate).HasColumnType("date");

                entity.HasMany(m => m.Payments)
                      .WithOne(p => p.CircleMember)
                      .HasForeignKey(p => p.CircleMemberId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.ToTable(tb => tb.HasCheckConstraint(
                    "CK_CircleMembers_PayoutOrder", "[PayoutOrder] >= 1"));
            });

            modelBuilder.Entity<CirclePayment>(entity =>
            {
                entity.Property(p => p.Amount).HasPrecision(18, 3);
                entity.Property(p => p.PaidDate).HasColumnType("date");

                // العضو لا يدفع نفس الشهر مرتين
                entity.HasIndex(p => new { p.CircleMemberId, p.MonthNumber }).IsUnique();

                entity.ToTable(tb =>
                {
                    tb.HasCheckConstraint("CK_CirclePayments_MonthNumber", "[MonthNumber] >= 1");
                    tb.HasCheckConstraint("CK_CirclePayments_Amount", "[Amount] > 0");
                });
            });
        }
    }
}
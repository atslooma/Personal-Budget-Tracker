using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBudgetTracker.API.Migrations
{
    /// <inheritdoc />
    public partial class AddSavingsCircles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SavingsCircles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<string>(type: "nvarchar(450)", maxLength: 450, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    MonthlyAmount = table.Column<decimal>(type: "decimal(18,3)", precision: 18, scale: 3, nullable: false),
                    StartMonth = table.Column<DateTime>(type: "date", nullable: false),
                    PaymentDueDay = table.Column<int>(type: "int", nullable: false),
                    GracePeriodDays = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SavingsCircles", x => x.Id);
                    table.CheckConstraint("CK_SavingsCircles_GracePeriodDays", "[GracePeriodDays] BETWEEN 0 AND 30");
                    table.CheckConstraint("CK_SavingsCircles_MonthlyAmount", "[MonthlyAmount] > 0");
                    table.CheckConstraint("CK_SavingsCircles_PaymentDueDay", "[PaymentDueDay] BETWEEN 1 AND 28");
                    table.ForeignKey(
                        name: "FK_SavingsCircles_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CircleMembers",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SavingsCircleId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PhoneNumber = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    PayoutOrder = table.Column<int>(type: "int", nullable: false),
                    IsMe = table.Column<bool>(type: "bit", nullable: false),
                    PayoutReceivedDate = table.Column<DateTime>(type: "date", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CircleMembers", x => x.Id);
                    table.CheckConstraint("CK_CircleMembers_PayoutOrder", "[PayoutOrder] >= 1");
                    table.ForeignKey(
                        name: "FK_CircleMembers_SavingsCircles_SavingsCircleId",
                        column: x => x.SavingsCircleId,
                        principalTable: "SavingsCircles",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CirclePayments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CircleMemberId = table.Column<int>(type: "int", nullable: false),
                    MonthNumber = table.Column<int>(type: "int", nullable: false),
                    Amount = table.Column<decimal>(type: "decimal(18,3)", precision: 18, scale: 3, nullable: false),
                    PaidDate = table.Column<DateTime>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CirclePayments", x => x.Id);
                    table.CheckConstraint("CK_CirclePayments_Amount", "[Amount] > 0");
                    table.CheckConstraint("CK_CirclePayments_MonthNumber", "[MonthNumber] >= 1");
                    table.ForeignKey(
                        name: "FK_CirclePayments_CircleMembers_CircleMemberId",
                        column: x => x.CircleMemberId,
                        principalTable: "CircleMembers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CircleMembers_SavingsCircleId",
                table: "CircleMembers",
                column: "SavingsCircleId");

            migrationBuilder.CreateIndex(
                name: "IX_CirclePayments_CircleMemberId_MonthNumber",
                table: "CirclePayments",
                columns: new[] { "CircleMemberId", "MonthNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SavingsCircles_UserId",
                table: "SavingsCircles",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CirclePayments");

            migrationBuilder.DropTable(
                name: "CircleMembers");

            migrationBuilder.DropTable(
                name: "SavingsCircles");
        }
    }
}

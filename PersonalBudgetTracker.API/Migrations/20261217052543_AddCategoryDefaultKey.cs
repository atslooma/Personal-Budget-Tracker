using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBudgetTracker.API.Migrations
{
    /// <inheritdoc />
    public partial class AddCategoryDefaultKey : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DefaultKey",
                table: "Categories",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DefaultKey",
                table: "Categories");
        }
    }
}

using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBudgetTracker.API.Migrations
{
    /// <inheritdoc />
    public partial class UseEmojiCategoryIcons : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "Icon",
                table: "Categories",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "🏷️",
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50,
                oldDefaultValue: "category");

            // تحديث أيقونات التصنيفات الموجودة من الأسماء إلى إيموجي
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'💼' WHERE Icon = N'wallet'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'💻' WHERE Icon = N'laptop'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'📈' WHERE Icon = N'trending-up'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'✨' WHERE Icon = N'plus-circle'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🍽️' WHERE Icon = N'utensils'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🚗' WHERE Icon = N'car'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🏠' WHERE Icon = N'home'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'💡' WHERE Icon = N'receipt'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🛍️' WHERE Icon = N'shopping-bag'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🩺' WHERE Icon = N'heart-pulse'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'📚' WHERE Icon = N'book-open'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🎬' WHERE Icon = N'film'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🧾' WHERE Icon = N'more-horizontal'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'☕' WHERE Icon = N'coffee'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'🏷️' WHERE Icon = N'category'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // إرجاع الأيقونات إلى الأسماء السابقة
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'wallet' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'💼'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'laptop' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'💻'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'trending-up' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'📈'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'plus-circle' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'✨'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'utensils' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🍽️'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'car' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🚗'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'home' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🏠'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'receipt' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'💡'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'shopping-bag' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🛍️'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'heart-pulse' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🩺'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'book-open' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'📚'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'film' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🎬'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'more-horizontal' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🧾'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'coffee' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'☕'");
            migrationBuilder.Sql("UPDATE Categories SET Icon = N'category' WHERE Icon COLLATE Latin1_General_100_BIN2 = N'🏷️'");

            migrationBuilder.AlterColumn<string>(
                name: "Icon",
                table: "Categories",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "category",
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50,
                oldDefaultValue: "🏷️");
        }
    }
}

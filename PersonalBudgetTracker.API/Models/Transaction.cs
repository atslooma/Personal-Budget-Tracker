namespace PersonalBudgetTracker.API.Models
{
    public class Transaction
    {
        public int Id { get; set; }
        public string UserId { get; set; } = string.Empty;//`UserId` وظيفته **ربط كل عملية مالية بالمستخدم الذي أنشأها، حتى تظهر لكل مستخدم عملياته الخاصة فقط**.
        public decimal Amount { get; set; }
        public string Type{ get; set; } = string.Empty; 
        public string Description { get; set; }= string.Empty;
        public DateTime Date { get; set; }
        public int CategoryId { get; set; }
        public Category? Category { get; set; }
    }
}

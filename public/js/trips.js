const token = localStorage.getItem("token");

const tripId = localStorage.getItem("tripId");

if (!token || !tripId) {

    window.location.href = "index.html";

}

// ===============================
// Load Expenses
// ===============================

async function loadExpenses() {

    try {

        const response = await fetch(GET_ALL_EXPENSES_API, {

            headers: {

                Authorization: `Bearer ${token}`

            }

        });

        const data = await response.json();

        if (!data.success) {

            alert(data.message);

            return;

        }

        const expenseContainer = document.getElementById("expenseContainer");

        expenseContainer.innerHTML = "";

        let total = 0;

        let count = 0;

        data.data.forEach(expense => {

            if (expense.trip._id !== tripId) return;

            count++;

            total += expense.amount;

            expenseContainer.innerHTML += `

            <div class="expense-card">

                <div class="expense-header">

                    <h3>${expense.title}</h3>

                    <div class="expense-amount">

                        ₹${expense.amount}

                    </div>

                </div>

                <div class="expense-details">

                    <p><b>Category:</b> ${expense.category}</p>

                    <p><b>Payment:</b> ${expense.paymentMode}</p>

                    <p><b>Date:</b> ${new Date(expense.expenseDate).toLocaleDateString()}</p>

                    <p><b>Location:</b> ${expense.location || "-"}</p>

                    <p><b>Notes:</b> ${expense.notes || "-"}</p>

                </div>

                ${
                    expense.receiptImage
                    ?
                    `<img class="receipt-image" src="http://localhost:5000/uploads/receipts/${expense.receiptImage}">`
                    :
                    ""
                }

                <div class="expense-actions">

                    <button
                    class="edit-btn"
                    onclick="editExpense('${expense._id}')">

                    Edit

                    </button>

                    <button
                    class="delete-btn"
                    onclick="deleteExpense('${expense._id}')">

                    Delete

                    </button>

                </div>

            </div>

            `;

        });

        document.getElementById("tripTotal").innerText = `₹${total}`;

        document.getElementById("expenseCount").innerText = count;

    }

    catch (error) {

        console.error(error);

    }

}

loadExpenses();

// ===============================
// Add Expense
// ===============================

document.getElementById("addExpenseBtn").addEventListener("click", () => {

    alert("Expense Form will be added in the next phase.");

});

// ===============================
// Delete Expense
// ===============================

async function deleteExpense(id) {

    if (!confirm("Delete this expense?")) return;

    const response = await fetch(

        `${GET_ALL_EXPENSES_API}/${id}`,

        {

            method: "DELETE",

            headers: {

                Authorization: `Bearer ${token}`

            }

        }

    );

    const data = await response.json();

    alert(data.message);

    loadExpenses();

}

// ===============================
// Edit Expense
// ===============================

function editExpense(id){

    alert("Edit Expense Module will be added in next phase.");

}

// ===============================
// Search
// ===============================

document.getElementById("search").addEventListener("keyup",function(){

    const value=this.value.toLowerCase();

    document.querySelectorAll(".expense-card").forEach(card=>{

        card.style.display=

        card.innerText.toLowerCase().includes(value)

        ?

        "block"

        :

        "none";

    });

});
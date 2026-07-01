// =====================================
// Authentication Check
// =====================================

const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "index.html";
}

// =====================================
// Load Logged In User
// =====================================

const user = JSON.parse(localStorage.getItem("user"));

if (user) {
    document.getElementById("userName").innerText = user.fullName;
}

// =====================================
// Load Trips
// =====================================

async function loadTrips() {

    try {

        const response = await fetch(GET_ALL_TRIPS_API, {

            method: "GET",

            headers: {

                Authorization: `Bearer ${token}`

            }

        });

        const data = await response.json();

        if (!data.success) {

            alert(data.message);

            return;

        }

        const tripContainer = document.getElementById("tripContainer");

        tripContainer.innerHTML = "";

        document.getElementById("totalTrips").innerText = data.count;

        let totalExpense = 0;

        data.data.forEach((trip) => {

            totalExpense += trip.totalExpense;

            tripContainer.innerHTML += `

            <div class="trip-card">

                <h3>${trip.name}</h3>

                <p><strong>Start :</strong> ${new Date(trip.startDate).toLocaleDateString()}</p>

                <p><strong>End :</strong> ${trip.endDate ? new Date(trip.endDate).toLocaleDateString() : "-"}</p>

                <p><strong>Total :</strong> ₹${trip.totalExpense}</p>

                <button onclick="openTrip('${trip._id}')">

                    Open Trip

                </button>

            </div>

            `;

        });

        document.getElementById("totalExpense").innerText = `₹${totalExpense}`;

        document.getElementById("averageExpense").innerText =

            data.count === 0

            ? "₹0"

            : `₹${Math.round(totalExpense / data.count)}`;

    }

    catch(error){

        console.error(error);

    }

}

loadTrips();

// =====================================
// Create Trip
// =====================================

document.getElementById("createTripBtn").addEventListener("click", async () => {

    const name = prompt("Trip Name");

    if(!name) return;

    const startDate = prompt("Start Date (YYYY-MM-DD)");

    if(!startDate) return;

    const endDate = prompt("End Date (Optional)");

    const response = await fetch(CREATE_TRIP_API,{

        method:"POST",

        headers:{

            "Content-Type":"application/json",

            Authorization:`Bearer ${token}`

        },

        body:JSON.stringify({

            name,

            startDate,

            endDate

        })

    });

    const data = await response.json();

    alert(data.message);

    if(data.success){

        loadTrips();

    }

});

// =====================================
// Open Trip
// =====================================

function openTrip(id){

    localStorage.setItem("tripId",id);

    window.location.href="trip.html";

}

// =====================================
// Logout
// =====================================

document.getElementById("logoutBtn").addEventListener("click",()=>{

    localStorage.clear();

    window.location.href="index.html";

});
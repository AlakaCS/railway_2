document.addEventListener('DOMContentLoaded', () => {
    // --- Element Selectors ---
    // Containers
    const loginContainer = document.getElementById('login-container');
    const appContainer = document.getElementById('app-container');
    const mainMenu = document.getElementById('main-menu');
    const pnrChecker = document.getElementById('pnr-checker');
    const searchFormContainer = document.getElementById('search-form');
    const searchResults = document.getElementById('search-results');
    const confirmation = document.getElementById('confirmation');

    // Forms & Inputs
    const loginForm = document.getElementById('login-form');
    const pnrForm = document.getElementById('pnr-form');
    const pnrInput = document.getElementById('pnr-input');
    const reservationForm = document.getElementById('reservation-form');
    
    // Buttons
    const logoutBtn = document.getElementById('logout-btn');
    const pnrNavBtn = document.getElementById('pnr-nav-btn');
    const searchNavBtn = document.getElementById('search-nav-btn');
    const backToMenuBtns = document.querySelectorAll('.btn-back-to-menu');
    const backToSearchBtn = document.getElementById('back-to-search');
    const newBookingBtn = document.getElementById('new-booking');

    // Display Areas
    const loginError = document.getElementById('login-error');
    const pnrDetails = document.getElementById('pnr-details');
    const trainsList = document.getElementById('trains-list');
    const pnrDisplay = document.getElementById('pnr-display');
    const ticketDetails = document.getElementById('ticket-details');

    // --- Initial Setup ---
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').setAttribute('min', today);
    document.getElementById('date').value = today;

    // --- State Management / Navigation ---
    const showScreen = (screen) => {
        // Hide all main screens first
        mainMenu.classList.add('hidden');
        pnrChecker.classList.add('hidden');
        searchFormContainer.classList.add('hidden');
        searchResults.classList.add('hidden');
        confirmation.classList.add('hidden');
        // Show the requested screen
        if (screen) {
            screen.classList.remove('hidden');
        }
    };

    // --- Event Listeners ---
    
    // Login
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        loginError.textContent = ''; 

        // Cosmetic login check: just ensures fields are not empty
        if (username && password) {
            loginContainer.classList.add('hidden');
            appContainer.classList.remove('hidden');
            appContainer.classList.add('flex');
            showScreen(mainMenu); // Redirect to main menu
        } else {
            loginError.textContent = 'Please enter a username and password.';
        }
    });

    // Logout
    logoutBtn.addEventListener('click', () => {
        appContainer.classList.add('hidden');
        appContainer.classList.remove('flex');
        loginContainer.classList.remove('hidden');
        loginForm.reset();
        showScreen(null); // Hide all screens within the app
    });
    
    // Main Menu Navigation
    pnrNavBtn.addEventListener('click', () => showScreen(pnrChecker));
    searchNavBtn.addEventListener('click', () => showScreen(searchFormContainer));
    
    // Back to Menu Buttons
    backToMenuBtns.forEach(btn => {
        btn.addEventListener('click', () => showScreen(mainMenu));
    });

    // "Modify Search" from results page
    backToSearchBtn.addEventListener('click', () => {
        showScreen(searchFormContainer);
    });

    // "Book Another Ticket" from confirmation page
    newBookingBtn.addEventListener('click', () => {
        showScreen(mainMenu);
        reservationForm.reset();
        document.getElementById('date').value = today;
    });

    // --- PNR Status Checker Logic ---
    pnrForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const pnrNumber = pnrInput.value.trim();
        if (!pnrNumber) return;

        pnrDetails.classList.remove('hidden');
        pnrDetails.innerHTML = '<p class="text-gray-600">Checking status...</p>';

        try {
            const response = await fetch(`http://localhost:3000/api/pnr/${pnrNumber}`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'PNR not found');

            pnrDetails.innerHTML = `
                <h3 class="font-bold text-lg mb-2">Booking Details</h3>
                <p><strong>PNR:</strong> ${data.pnr_no}</p>
                <p><strong>Train:</strong> ${data.train_name} (${data.train_no})</p>
                <p><strong>From:</strong> ${data.source}</p>
                <p><strong>To:</strong> ${data.destination}</p>
                <p><strong>Date:</strong> ${new Date(data.journey_date + 'T00:00:00').toDateString()}</p>
                <p><strong>Status:</strong> <span class="font-bold text-green-600">Confirmed</span></p>
            `;
        } catch (error) {
            pnrDetails.innerHTML = `<p class="text-red-500">${error.message}.</p>`;
        }
    });

    // --- Train Search Logic ---
    reservationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fromStation = document.getElementById('from').value.trim();
        const toStation = document.getElementById('to').value.trim();
        const journeyDate = document.getElementById('date').value;
        const journeyClass = document.getElementById('class').value;
        if (!fromStation || !toStation) return;

        showScreen(searchResults);
        trainsList.innerHTML = '<p class="text-center text-gray-600">Searching...</p>';

        try {
            const apiUrl = `http://localhost:3000/api/trains?from=${encodeURIComponent(fromStation)}&to=${encodeURIComponent(toStation)}&date=${journeyDate}&class=${encodeURIComponent(journeyClass)}`;
            const response = await fetch(apiUrl);
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.message || 'Server error');
            }
            const trains = await response.json();
            displayTrains(fromStation, toStation, trains);
        } catch (error) {
            trainsList.innerHTML = `<p class="text-red-600 text-center">${error.message}</p>`;
        }
    });

    function displayTrains(from, to, trains) {
        trainsList.innerHTML = '';
        if (trains.length === 0) {
            trainsList.innerHTML = '<p class="text-center text-gray-600">No direct trains found.</p>';
            return;
        }
        trains.forEach(train => {
            const availabilityClass = train.availability.startsWith('Available') ? 'text-green-600' : 'text-red-500';
            const bookDisabled = !train.availability.startsWith('Available');
            const trainCardHTML = `
                <div class="train-card bg-white p-5 rounded-lg shadow-sm border flex flex-col md:flex-row justify-between items-start md:items-center">
                    <div>
                        <p class="font-bold text-lg">${train.train_name} (${train.train_no})</p>
                        <div class="text-sm text-gray-600 mt-2">
                            <span><strong>Dep:</strong> ${train.departure_time} (${from})</span> | 
                            <span><strong>Arr:</strong> ${train.arrival_time} (${to})</span>
                        </div>
                    </div>
                    <div class="text-left md:text-right mt-4 md:mt-0">
                        <p class="font-semibold ${availabilityClass}">${train.availability}</p>
                        <button class="btn text-white font-semibold py-2 px-5 rounded-md mt-2 ${bookDisabled ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}"
                            data-train-name="${train.train_name}" data-train-no="${train.train_no}" ${bookDisabled ? 'disabled' : ''}>
                            Book Now
                        </button>
                    </div>
                </div>`;
            trainsList.insertAdjacentHTML('beforeend', trainCardHTML);
        });
        trainsList.querySelectorAll('button:not([disabled])').forEach(button => {
            button.addEventListener('click', handleBooking);
        });
    }

    // --- Booking Logic ---
    async function handleBooking(event) {
        const button = event.currentTarget;
        button.disabled = true;
        button.textContent = 'Booking...';

        const { trainNo, trainName } = button.dataset;
        const fromStation = document.getElementById('from').value;
        const toStation = document.getElementById('to').value;
        const journeyDate = document.getElementById('date').value;
        const journeyClass = document.getElementById('class').value;

        try {
            const response = await fetch('http://localhost:3000/api/book', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    train_no: trainNo,
                    class: journeyClass,
                    train_name: trainName,
                    source: fromStation,
                    destination: toStation,
                    journey_date: journeyDate
                }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Booking failed.');

            pnrDisplay.textContent = result.pnr_no;
            ticketDetails.innerHTML = `
                <p><strong>Train:</strong> ${trainName} (${trainNo})</p>
                <p><strong>From:</strong> ${fromStation}</p>
                <p><strong>To:</strong> ${toStation}</p>
                <p><strong>Date:</strong> ${new Date(journeyDate + 'T00:00:00').toDateString()}</p>`;
            showScreen(confirmation);
        } catch (error) {
            alert(`Booking failed: ${error.message}`);
            button.disabled = false;
            button.textContent = 'Book Now';
        }
    }
});


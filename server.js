const express = require('express');
// Use the 'mysql2' package which supports modern MySQL authentication
const mysql = require('mysql2'); 
const cors = require('cors');

const app = express();
const port = 3000;

// --- Middleware ---
// Enable Cross-Origin Resource Sharing (CORS) for all routes
app.use(cors());
// Parse incoming JSON requests
app.use(express.json());

// --- MySQL Database Connection ---
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root', // Default XAMPP username
  password: '1234',   // Default XAMPP password
  database: 'railway_reservation' // The database name you created
});

db.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL database:', err);
    return;
  }
  console.log('Connected to MySQL database successfully.');
});

// --- API Endpoints ---

// Endpoint to search for available trains
app.get('/api/trains', (req, res) => {
  const { from, to, date, class: journeyClass } = req.query;

  // An improved SQL query using a JOIN to fetch all necessary data in one go.
  // This is more efficient and ensures we get the train_name.
  const sql = `
    SELECT 
        t.train_no,
        t.train_name,
        t.source,
        t.destination,
        ta.class,
        ta.departure_time,
        ta.arrival_time
    FROM trains t
    JOIN train_avail ta ON t.train_no = ta.train_no
    WHERE t.source = ? AND t.destination = ? AND ta.class = ?`;

  db.query(sql, [from, to, journeyClass], (err, results) => {
    if (err) {
      console.error('Error fetching train data:', err);
      return res.status(500).json({ message: 'Database query failed' });
    }
    
    // The rest of the logic remains the same.
    // We map over the results to add the simulated availability.
    const trainsWithAvailability = results.map(train => ({
        ...train,
        availability: `Available-${Math.floor(Math.random() * 50) + 10}`
    }));

    res.json(trainsWithAvailability);
  });
});

// Endpoint to book a ticket
app.post('/api/book', (req, res) => {
    const { train_no, train_name, source, destination, journey_date } = req.body;
    
    // Generate a random 10-digit PNR number
    const pnr_no = Math.floor(1000000000 + Math.random() * 9000000000).toString();

    const booking = {
        pnr_no,
        train_no,
        train_name,
        source,
        destination,
        journey_date
    };

    const sql = 'INSERT INTO bookings SET ?';
    db.query(sql, booking, (err, result) => {
        if (err) {
            console.error('Error inserting booking:', err);
            return res.status(500).json({ message: 'Failed to book ticket.' });
        }
        res.status(201).json({ message: 'Booking successful!', pnr_no });
    });
});


// Endpoint to check PNR status
app.get('/api/pnr/:pnr_no', (req, res) => {
    const { pnr_no } = req.params;
    const sql = 'SELECT * FROM bookings WHERE pnr_no = ?';

    db.query(sql, [pnr_no], (err, results) => {
        if (err) {
            console.error('Error fetching PNR data:', err);
            return res.status(500).json({ message: 'Database query failed' });
        }
        if (results.length > 0) {
            res.json(results[0]);
        } else {
            res.status(444).json({ message: 'PNR not found' });
        }
    });
});


// --- Start the Server ---
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});


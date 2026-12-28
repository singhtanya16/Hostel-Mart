<p align="center">
  <img src="https://img.shields.io/badge/PROJECT-COMPLETED-success?style=for-the-badge" />
  <img src="https://img.shields.io/badge/PROJECT-FULL%20STACK-blue?style=for-the-badge" />
</p>

<h1 align="center">🛒 HOSTEL MART</h1>

<h3 align="center">Smart Group Shopping Platform for Hostel Students</h3>
<p align="center">
  <a href="https://singhtanya16.github.io/Hostel-Mart/">🌐 Live Website</a>
  &nbsp;|&nbsp;
  <a href="https://github.com/singhtanya16/Hostel-Mart">📂 GitHub Repository</a>
</p>

<p align="center">
  Shop Together. Save Together.
</p>

---

## 📌 About The Project

Hostel Mart is a full-stack group shopping platform developed to make online shopping more affordable and convenient for hostel students.

It enables students to create shopping groups, share product links, coordinate purchases, verify product details, split expenses and manage payments collaboratively.

The platform simplifies group purchasing by allowing multiple students to combine their shopping requirements into a single coordinated order.

---

## ✨ Key Features

- **User Authentication:** Secure signup and login using JWT authentication.
- **Email Verification:** Verify email addresses during user registration.
- **Password Recovery:** Reset forgotten passwords securely through email.
- **Create Shopping Groups:** Create groups with unique group codes.
- **Join Shopping Groups:** Join existing groups using group codes.
- **Platform Selection:** Select shopping platforms such as Blinkit, Zepto and Swiggy Instamart.
- **External Product Sharing:** Share product links within shopping groups.
- **Product Extraction:** Extract product information from supported external product links.
- **Product Verification:** Organisers verify product names and prices.
- **Expense Splitting:** Calculate individual member contributions.
- **UPI & QR Payments:** Organisers can provide UPI ID, QR code or both.
- **Payment Verification:** Organisers can verify or reject submitted payments.
- **Automated Payment Rounds:** Manage payment deadlines and pending contributions.
- **Order Management:** Track and confirm external shopping orders.
- **Dashboard:** View and manage shopping groups and activities.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Frontend structure |
| CSS3 | Styling and responsive UI |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Backend framework |
| MongoDB | Database |
| Mongoose | Database modelling |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Axios | HTTP requests |
| Cheerio | HTML parsing |
| Multer | File uploads |
| Git & GitHub | Version control |

---

## 📸 Application Screenshots

### 🏠 Homepage

![Hostel Mart Homepage](./screenshots/home.png)

### 📊 Dashboard

![Hostel Mart Dashboard](./screenshots/dashboard.png)

---

## ⚙️ Installation & Setup

Follow these steps to run Hostel Mart locally.

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or MongoDB instance
- Git
- Visual Studio Code
- Live Server extension (VS Code)

### 1. Clone the Repository

```bash
git clone https://github.com/singhtanya16/Hostel-Mart.git
```

### 2. Navigate to the Project

```bash
cd Hostel-Mart
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

For a fresh clone, copy the example file:

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure the following variables:


```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
TEST_ORGANISER_PASSWORD=your_test_password

FRONTEND_URL=your_frontend_url

EMAIL_USER=your_gmail_address
GMAIL_CLIENT_ID=your_gmail_client_id
GMAIL_CLIENT_SECRET=your_gmail_client_secret
GMAIL_REFRESH_TOKEN=your_gmail_refresh_token

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Replace the placeholder values with your own configuration.

**Important:** Never upload your `.env` file or expose database credentials and JWT secrets on GitHub.

### 5. Start the Backend Server

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The backend runs at:

```text
http://localhost:5000
```

### 6. Run the Frontend

1. Open the project folder in Visual Studio Code.
2. Open `index.html`.
3. Right-click and select **Open with Live Server**.
4. The Hostel Mart homepage will open in your browser.

The frontend communicates with the backend through:

```text
http://localhost:5000/api
```

---

## 📁 Project Structure

```text
HOSTEL_MART/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── integrations/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── seeds/
│   ├── services/
│   ├── uploads/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── screenshots/
│   ├── home.png
│   └── dashboard.png
│
├── index.html
├── login.html
├── dashboard.html
├── group.html
├── checkout.html
├── orders.html
├── payment.html
├── catalogue.html
├── admin.html
│
├── api.js
├── script.js
├── style.css
│
├── README.md
└── .gitignore
```

---

## 🔄 Application Workflow

1. Students register or log in.
2. A student creates a shopping group.
3. Other students join using the unique group code.
4. The organiser selects a shopping platform.
5. Members share external product links.
6. The organiser verifies product details and prices.
7. The system calculates individual contributions.
8. The organiser confirms the external bill and starts a payment round.
9. Members submit their payment references.
10. The organiser verifies submitted payments.
11. The external order is confirmed and tracked within Hostel Mart.

---

## 🔐 Security

- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected backend routes.
- Email verification during registration.
- Secure password reset using time-limited tokens.
- Role-based access control for group organisers and members.
- Payment verification and authorization checks.
- Environment variables for sensitive configuration.
- Git ignore rules for credentials and uploaded files.

---

## 🚀 Future Improvements

- Real-time group updates.
- External order tracking integration.
- Enhanced product extraction across shopping platforms.
- Improved mobile responsiveness.
- Payment gateway integration.
---

## 👩‍💻 Developer

**Tanya Singh**

B.Tech Computer Science & Information Technology

GitHub: [@singhtanya16](https://github.com/singhtanya16)

---

## ⭐ Support

If you find this project interesting, consider giving the repository a star!

**Hostel Mart — Shop Together. Save Together.**

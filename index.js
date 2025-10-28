const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = "your_jwt_secret"; // Use strong secret in production!

app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect("mongodb+srv://cse:hi@cluster0.u8whvzd.mongodb.net/fsd_quiz_app", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("MongoDB connected"))
.catch((err) => console.error(err));

// Schemas
const UserSchema = new mongoose.Schema({
  fullName: String,
  email: { type: String, unique: true },
  username: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ["user", "admin", "superadmin"], default: "user" },
  marks: { type: Number, default: 0 },
});

const QuestionSchema = new mongoose.Schema({
  question: String,
  options: [String],
  correctAnswer: String,
});

const User = mongoose.model("User", UserSchema);
const Question = mongoose.model("Question", QuestionSchema);

// Middleware: verify JWT and set req.user
const authMiddleware = (req, res, next) => {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json({ message: "Unauthorized, token missing" });

  try {
    const decoded = jwt.verify(token.split(" ")[1], JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: "Unauthorized, invalid token" });
  }
};

// Middleware: check admin role
const adminMiddleware = (req, res, next) => {
  if (req.user.role !== "admin" && req.user.role !== "superadmin") {
    return res.status(403).json({ message: "Forbidden, admin only" });
  }
  next();
};

// Middleware: check superadmin role
const superAdminMiddleware = (req, res, next) => {
  if (req.user.role !== "superadmin") {
    return res.status(403).json({ message: "Forbidden, superadmin only" });
  }
  next();
};

// Signup route (normal user signup)
app.post("/signup", async (req, res) => {
  const { fullName, email, username, password } = req.body;
  if (!fullName || !email || !username || !password)
    return res.status(400).json({ message: "All fields are required" });

  try {
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser)
      return res.status(400).json({ message: "Email or username already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      fullName,
      email,
      username,
      password: hashedPassword,
      role: "user", // normal user
    });

    await user.save();

    return res.status(201).json({ message: "User created" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
});
app.get("/users", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    // Only users with role "user"
    const users = await User.find({ role: "user" }, "fullName email username role marks");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});


// Get all admins (superadmin only)
app.get("/admins", authMiddleware, superAdminMiddleware, async (req, res) => {
  try {
    // Find all users with role "admin"
    const admins = await User.find({ role: "admin" }, "fullName email username");
    res.json(admins);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Superadmin route: create new admin user
app.post("/add-admin", authMiddleware, superAdminMiddleware, async (req, res) => {
  const { fullName, email, username, password } = req.body;
  if (!fullName || !email || !username || !password)
    return res.status(400).json({ message: "All fields are required" });

  try {
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser)
      return res.status(400).json({ message: "Email or username already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const adminUser = new User({
      fullName,
      email,
      username,
      password: hashedPassword,
      role: "admin", // must be admin role
    });

    await adminUser.save();

    return res.status(201).json({ message: "Admin user created" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
});

// Login route
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: "Username and password required" });

  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign(
      { id: user._id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({ token, username: user.username, role: user.role });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
});
// Get all questions (any logged in user)
app.get("/questions", authMiddleware, async (req, res) => {
  try {
    const questions = await Question.find({}, "-correctAnswer"); // hide correctAnswer from user
    res.json(questions);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Admin CRUD on questions

// Create question
app.post("/questions", authMiddleware, adminMiddleware, async (req, res) => {
  const { question, options, correctAnswer } = req.body;
  if (!question || !options || !correctAnswer)
    return res.status(400).json({ message: "All fields required" });

  try {
    const newQ = new Question({ question, options, correctAnswer });
    await newQ.save();
    res.status(201).json(newQ);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});
// Admin route: get all questions including correctAnswer
app.get("/questions/admin", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const questions = await Question.find({}); // includes correctAnswer
    res.json(questions);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Update question
app.put("/questions/:id", authMiddleware, adminMiddleware, async (req, res) => {
  const { id } = req.params;
  const { question, options, correctAnswer } = req.body;

  try {
    const updatedQ = await Question.findByIdAndUpdate(
      id,
      { question, options, correctAnswer },
      { new: true }
    );
    if (!updatedQ) return res.status(404).json({ message: "Question not found" });
    res.json(updatedQ);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Delete question
app.delete("/questions/:id", authMiddleware, adminMiddleware, async (req, res) => {
  const { id } = req.params;
  try {
    const deletedQ = await Question.findByIdAndDelete(id);
    if (!deletedQ) return res.status(404).json({ message: "Question not found" });
    res.json({ message: "Question deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Submit answers and update user marks
app.post("/submit", authMiddleware, async (req, res) => {
  const { answers } = req.body; // [{ questionId, selectedAnswer }]

  try {
    const questions = await Question.find({ _id: { $in: answers.map(a => a.questionId) } });

    let score = 0;
    answers.forEach(({ questionId, selectedAnswer }) => {
      const q = questions.find(quest => quest._id.toString() === questionId);
      if (q && q.correctAnswer === selectedAnswer) score++;
    });

    await User.findByIdAndUpdate(req.user.id, { marks: score });

    res.json({ score });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Get user marks (user or admin)
app.get("/marks/:username", authMiddleware, async (req, res) => {
  const { username } = req.params;

  if (req.user.username !== username && req.user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }

  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ username: user.username, marks: user.marks });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

mongoose.connect("mongodb+srv://cse:hi@cluster0.u8whvzd.mongodb.net/fsd_quiz_app", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const UserSchema = new mongoose.Schema({
  fullName: String,
  email: { type: String, unique: true },
  username: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ["user", "admin", "superadmin"], default: "user" },
  marks: { type: Number, default: 0 },
});

const User = mongoose.model("User", UserSchema);

async function createSuperadmin() {
  const existing = await User.findOne({ username: "superadmin" });
  if (existing) {
    console.log("Superadmin already exists");
    mongoose.disconnect();
    return;
  }

  const hashedPassword = await bcrypt.hash("superpassword", 10);

  const superadmin = new User({
    fullName: "Super Admin",
    email: "superadmin@example.com",
    username: "superadmin",
    password: hashedPassword,
    role: "superadmin",
  });

  await superadmin.save();
  console.log("Superadmin created successfully");
  mongoose.disconnect();
}

createSuperadmin();


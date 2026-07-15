import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DB_FILE = path.join(__dirname, "data", "db.json");

// Ensure data directory exists
if (!fs.existsSync(path.join(__dirname, "data"))) {
  fs.mkdirSync(path.join(__dirname, "data"), { recursive: true });
}

// Initial default seed products
const defaultProducts = [
  {
    id: "prod-1",
    name: "Aether Sound Headset",
    price: 299,
    description: "Premium wireless noise-canceling headphones featuring advanced hybrid active noise cancellation, custom high-fidelity drivers, and immersive spatial audio with dynamic head tracking. Enjoy up to 45 hours of ultra-crisp audio playback on a single charge.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=800",
    category: "Electronics",
    stock: 12,
    rating: { rate: 4.8, count: 124 }
  },
  {
    id: "prod-2",
    name: "Nomad Leather Backpack",
    price: 189,
    description: "Handcrafted from full-grain vegetable-tanned leather, this vintage-inspired traveler backpack combines rugged durability with modern utility. Features a padded laptop sleeve (up to 16\"), water-resistant canvas lining, and quick-access magnetic straps.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=800",
    category: "Travel",
    stock: 8,
    rating: { rate: 4.6, count: 89 }
  },
  {
    id: "prod-3",
    name: "Luminary Mechanical Keyboard",
    price: 149,
    description: "An elegant compact mechanical keyboard with hot-swappable custom linear tactile switches, precision-machined aluminum housing, and customizable south-facing RGB backlighting. Features seamless tri-mode connectivity (Bluetooth, 2.4Ghz, and USB-C).",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&q=80&w=800",
    category: "Electronics",
    stock: 15,
    rating: { rate: 4.9, count: 215 }
  },
  {
    id: "prod-4",
    name: "Apex Ergonomic Chair",
    price: 349,
    description: "Engineered for deep-focus comfort, the Apex features self-adjusting adaptive lumbar support, 4D adjustable armrests, and high-density breathable structural mesh. Completely customizable tilt, height, and seat depth controls keep you focused all day long.",
    image: "https://images.unsplash.com/photo-1505797149-43b0069ec26b?auto=format&fit=crop&q=80&w=800",
    category: "Furniture",
    stock: 5,
    rating: { rate: 4.7, count: 76 }
  },
  {
    id: "prod-5",
    name: "Solaris Smart Flask",
    price: 45,
    description: "Double-walled vacuum-insulated stainless steel hydration flask featuring a beautiful integrated OLED touch screen in the cap that displays real-time beverage temperature. Equipped with a built-in UV-C sterilization system to eliminate 99.9% of bacteria.",
    image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&q=80&w=800",
    category: "Wellness",
    stock: 25,
    rating: { rate: 4.5, count: 142 }
  },
  {
    id: "prod-6",
    name: "Chronos Minimalist Watch",
    price: 220,
    description: "A striking tribute to classic horology, the Chronos features a custom Japanese automatic movement, a scratch-resistant dome sapphire crystal face, and a rich, hand-stitched Italian leather strap. Rated for water resistance up to 50 meters.",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=800",
    category: "Apparel",
    stock: 10,
    rating: { rate: 4.7, count: 104 }
  },
  {
    id: "prod-7",
    name: "Orbit Desk Mat",
    price: 59,
    description: "Crafted from double-layered premium sustainable Merino wool felt with an integrated magnetic cable organization rail. This luxurious mat protects your workspace desk surface, prevents mouse jitter, and keeps all workspace essential cables neatly sorted.",
    image: "https://images.unsplash.com/photo-1632292224971-0d45778bd364?auto=format&fit=crop&q=80&w=800",
    category: "Furniture",
    stock: 30,
    rating: { rate: 4.4, count: 52 }
  },
  {
    id: "prod-8",
    name: "Horizon Smart Lamp",
    price: 79,
    description: "An elegant sculptural ambient LED desk light designed to align with your natural circadian rhythm. Features seamless mobile integration, dynamic dual-tone color transitions, and an intelligent sunrise wake-up scheduling mode.",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&q=80&w=800",
    category: "Electronics",
    stock: 14,
    rating: { rate: 4.8, count: 91 }
  }
];

// Read database or seed it
function getDb() {
  if (!fs.existsSync(DB_FILE)) {
    const initialDb = {
      users: [
        {
          id: "user-admin",
          email: "admin@store.com",
          passwordHash: hashPassword("admin123"),
          name: "Administrator",
          role: "admin"
        },
        {
          id: "user-test",
          email: "abhinayakaki@gmail.com",
          passwordHash: hashPassword("password123"),
          name: "Abhinaya Kaki",
          role: "user"
        }
      ],
      products: defaultProducts,
      orders: [],
      carts: {}
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), "utf8");
    return initialDb;
  }

  try {
    const content = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(content);
  } catch (error) {
    console.error("Error reading database file, resetting to default:", error);
    const initialDb = {
      users: [],
      products: defaultProducts,
      orders: [],
      carts: {}
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), "utf8");
    return initialDb;
  }
}

function writeDb(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// In-memory active sessions store
// Maps SessionToken -> UserId
const SESSIONS: Record<string, string> = {};

async function startServer() {
  const app = express();
  app.use(express.json());

  // Simple Request Logger
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  // Auth Middleware
  const authenticateUser = (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized. Missing authentication token." });
    }

    const token = authHeader.substring(7);
    const userId = SESSIONS[token];
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized. Invalid or expired token." });
    }

    const db = getDb();
    const user = db.users.find((u: any) => u.id === userId);
    if (!user) {
      return res.status(401).json({ error: "User no longer exists." });
    }

    req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    next();
  };

  // --- API ROUTES ---

  // Auth: Register
  app.post("/api/auth/register", (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const db = getDb();
    const existingUser = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: "An account with this email already exists." });
    }

    const newUser = {
      id: "user-" + crypto.randomBytes(8).toString("hex"),
      email: email.toLowerCase(),
      passwordHash: hashPassword(password),
      name,
      role: "user" as const
    };

    db.users.push(newUser);
    writeDb(db);

    // Create session
    const token = "session_" + crypto.randomBytes(16).toString("hex");
    SESSIONS[token] = newUser.id;

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role
      }
    });
  });

  // Auth: Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const db = getDb();
    const user = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.passwordHash !== hashPassword(password)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    // Create session
    const token = "session_" + crypto.randomBytes(16).toString("hex");
    SESSIONS[token] = user.id;

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  });

  // Auth: Get Current User profile
  app.get("/api/auth/me", authenticateUser, (req: any, res) => {
    res.json({ user: req.user });
  });

  // Auth: Logout
  app.post("/api/auth/logout", (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      delete SESSIONS[token];
    }
    res.json({ success: true });
  });

  // Products: Get All
  app.get("/api/products", (req, res) => {
    const db = getDb();
    const search = req.query.search ? String(req.query.search).toLowerCase() : "";
    const category = req.query.category ? String(req.query.category) : "";

    let filtered = db.products;

    if (category && category !== "All") {
      filtered = filtered.filter((p: any) => p.category.toLowerCase() === category.toLowerCase());
    }

    if (search) {
      filtered = filtered.filter(
        (p: any) =>
          p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search)
      );
    }

    res.json(filtered);
  });

  // Products: Get Details
  app.get("/api/products/:id", (req, res) => {
    const db = getDb();
    const product = db.products.find((p: any) => p.id === req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }
    res.json(product);
  });

  // Cart: Retrieve
  app.get("/api/cart", authenticateUser, (req: any, res) => {
    const db = getDb();
    const userId = req.user.id;
    const cartItems = db.carts[userId] || [];
    res.json(cartItems);
  });

  // Cart: Save/Update Cart (Full Sync)
  app.post("/api/cart", authenticateUser, (req: any, res) => {
    const { items } = req.body; // Expect array of { productId, quantity }
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: "Invalid cart items layout. Array is expected." });
    }

    const db = getDb();
    const userId = req.user.id;

    // Validate products exist
    const validItems = items.filter(item => {
      return db.products.some((p: any) => p.id === item.productId) && Number(item.quantity) > 0;
    });

    db.carts[userId] = validItems;
    writeDb(db);

    res.json({ success: true, cart: validItems });
  });

  // Orders: Place Order
  app.post("/api/orders", authenticateUser, (req: any, res) => {
    const { items, shippingAddress, paymentMethod } = req.body;
    const userId = req.user.id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Order items are required." });
    }

    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.address || !shippingAddress.city || !shippingAddress.zipCode || !shippingAddress.country) {
      return res.status(400).json({ error: "A complete shipping address is required." });
    }

    const db = getDb();

    // Map and validate order items, calculate totals, decrease stock
    let total = 0;
    const orderItems: any[] = [];

    for (const item of items) {
      const product = db.products.find((p: any) => p.id === item.productId);
      if (!product) {
        return res.status(400).json({ error: `Product with id ${item.productId} was not found.` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({ error: `Insufficient stock for product '${product.name}'. Remaining: ${product.stock}` });
      }

      const quantity = Number(item.quantity);
      total += product.price * quantity;

      // Deduct stock
      product.stock -= quantity;

      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        image: product.image
      });
    }

    const newOrder = {
      id: "order-" + crypto.randomBytes(8).toString("hex"),
      userId,
      items: orderItems,
      total,
      status: "processing" as const,
      createdAt: new Date().toISOString(),
      shippingAddress,
      paymentMethod: paymentMethod || "Credit Card"
    };

    db.orders.push(newOrder);

    // Clear active cart in DB
    db.carts[userId] = [];

    writeDb(db);

    res.status(212).json({
      success: true,
      order: newOrder
    });
  });

  // Orders: Get User's Orders
  app.get("/api/orders", authenticateUser, (req: any, res) => {
    const db = getDb();
    const userId = req.user.id;
    const userOrders = db.orders.filter((o: any) => o.userId === userId);

    // Sort newest orders first
    userOrders.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json(userOrders);
  });

  // --- VITE MIDDLEWARE INTERFACE ---

  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite dev middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started. Accessible on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Critical error while booting backend server:", err);
});

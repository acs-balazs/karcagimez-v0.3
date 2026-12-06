import dotenv from "dotenv";
import app from "./src/app.js";
import { backfillMissingProductColors } from "./src/controllers/productController.js";

dotenv.config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
	console.error("KRITIKUS HIBA: A JWT_SECRET hiányzik vagy rövidebb 32 karakternél!");
	process.exit(1);
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
	void backfillMissingProductColors();
	console.log(`Thats the server port ${PORT}`);
});

import express from "express";
import { verifyAdmin } from "../middlewares/auth.js";
import {
	createAlbumImage,
	createBlock,
	createImage,
	createYear,
	deleteAlbumImage,
	deleteBlock,
	deleteImage,
	deleteYear,
	getStory,
	moveAlbumImage,
	moveBlock,
	updateAlbumImage,
	updateBlock,
	updateImage,
} from "../controllers/storyController.js";

const router = express.Router();

router.get("/", getStory);
router.use(verifyAdmin);
router.post("/years", createYear);
router.delete("/years/:id", deleteYear);
router.post("/years/:yearId/album", createAlbumImage);
router.put("/album/:id", updateAlbumImage);
router.patch("/album/:id/move", moveAlbumImage);
router.delete("/album/:id", deleteAlbumImage);
router.post("/years/:yearId/blocks", createBlock);
router.put("/blocks/:id", updateBlock);
router.delete("/blocks/:id", deleteBlock);
router.patch("/blocks/:id/move", moveBlock);
router.post("/blocks/:blockId/images", createImage);
router.put("/images/:id", updateImage);
router.delete("/images/:id", deleteImage);

export default router;

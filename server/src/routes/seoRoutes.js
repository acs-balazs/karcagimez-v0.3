import { Router } from "express";
import {
	getLlmsFullTxt,
	getLlmsTxt,
	getRobotsTxt,
	getSitemapXml,
	renderSeoPage,
} from "../controllers/seoController.js";

const router = Router();

router.get("/robots.txt", getRobotsTxt);
router.get("/sitemap.xml", getSitemapXml);
router.get("/llms.txt", getLlmsTxt);
router.get("/llms-full.txt", getLlmsFullTxt);

router.get(
	[
		"/",
		"/termekek",
		"/termek/:slug",
		"/tortenet",
		"/kapcsolat",
		"/adatvedelmi-tajekoztato",
		"/admin",
		"/admin/*",
	],
	renderSeoPage,
);

export default router;

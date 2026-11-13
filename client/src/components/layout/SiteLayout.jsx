import Footer from "./Footer.jsx";
import { SiteNavbar } from "./Navbar.jsx";

function SiteLayout({ children }) {
	return (
		<div className="flex min-h-screen flex-col">
			<SiteNavbar />
			<main className="flex-1 max-[680px]:pb-20">{children}</main>
			<Footer />
		</div>
	);
}

export default SiteLayout;

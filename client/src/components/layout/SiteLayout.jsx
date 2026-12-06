import Footer from "./Footer.jsx";
import { SiteNavbar } from "./SiteNavbar.jsx";
import { Outlet } from "react-router-dom";

function SiteLayout() {
	return (
		<div className="flex min-h-svh min-w-0 flex-col overflow-x-hidden">
			<SiteNavbar />
			<main className="min-w-0 flex-1 overflow-x-clip pt-21 max-[680px]:pt-[74px] max-[680px]:pb-20">
				<Outlet />
			</main>
			<Footer />
		</div>
	);
}

export default SiteLayout;

import { IconLoader2, IconSearch, IconX } from "@tabler/icons-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { cn } from "../../../lib/utils.js";

function HoneySearchBar({
	className,
	inputSize = "md",
	isLoading = false,
	onChange,
	onClear,
	placeholder = "Keress a mézek között…",
	value = "",
	...props
}) {
	const shouldReduceMotion = useReducedMotion();
	const inputRef = useRef(null);

	const sizeClasses = {
		sm: "h-9 px-3 text-xs pl-10 pr-10",
		md: "h-[48px] px-4 text-sm sm:text-base pl-11 pr-12",
		lg: "h-12 px-5 text-base pl-12 pr-14",
	};

	const handleClear = () => {
		if (onClear) {
			onClear();
		}
		if (inputRef.current) {
			inputRef.current.focus();
		}
	};

	return (
		<form role="search" className={cn("relative w-full min-w-0", className)}>
			<span
				aria-hidden="true"
				className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 flex items-center justify-center text-system-grey-400"
			>
				<AnimatePresence initial={false} mode="wait">
					{isLoading ? (
						<motion.span
							animate={{ opacity: 1, scale: 1 }}
							className="flex items-center justify-center"
							exit={{ opacity: 0, scale: 0.7 }}
							initial={{ opacity: 0, scale: 0.7 }}
							key="loader"
							transition={{ duration: 0.16 }}
						>
							<IconLoader2
								className="animate-spin text-system-grey-200"
								size={19}
								stroke={2.2}
							/>
						</motion.span>
					) : (
						<motion.span
							animate={{ opacity: 1, scale: 1 }}
							className="flex items-center justify-center"
							exit={{ opacity: 0, scale: 0.7 }}
							initial={{ opacity: 0, scale: 0.7 }}
							key="search"
							transition={{ duration: 0.16 }}
						>
							<IconSearch
								className="text-system-grey-300"
								size={19}
								stroke={2}
							/>
						</motion.span>
					)}
				</AnimatePresence>
			</span>

			<motion.input
				aria-label={placeholder}
				autoComplete="off"
				autoCorrect="off"
				data-lpignore="true"
				data-1p-ignore="true"
				data-form-type="other"
				className={cn(
					"no-primary-outline flex w-full min-w-0 rounded-full bg-[#191815]/85 text-white",
					"placeholder:text-system-grey-400 selection:bg-white/20 selection:text-white",
					"shadow-[0_4px_24px_rgba(0,0,0,0.35)]",
					"transition-[background-color,border-color,box-shadow,opacity,transform] duration-200",
					"outline-none focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 [outline:none!important]",
					"border-2 border-system-grey-400/55 hover:border-system-grey-300 hover:bg-[#191815]/95",
					"focus:bg-[#191815] focus:shadow-[0_0_0_3px_rgba(255,255,255,0.18),0_4px_24px_rgba(0,0,0,0.45)]",
					"[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none",
					"[&::-webkit-search-decoration]:hidden [&::-webkit-search-decoration]:appearance-none",
					"disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-35",
					sizeClasses[inputSize] || sizeClasses.md,
				)}
				data-slot="honey-search-input"
				inputMode="search"
				onChange={onChange}
				placeholder={placeholder}
				ref={inputRef}
				spellCheck="false"
				style={{ outline: "none", outlineOffset: 0 }}
				transition={{ type: "spring", stiffness: 360, damping: 30 }}
				type="search"
				name="search"
				id="honey-search"
				value={value}
				whileFocus={shouldReduceMotion ? undefined : { y: -1 }}
				{...props}
			/>

			<AnimatePresence>
				{value && value.length > 0 && (
					<motion.button
						animate={{ scale: 1, opacity: 1 }}
						aria-label="Keresés törlése"
						className="absolute right-3.5 top-1/2 -translate-y-1/2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-system-grey-500/70 text-white shadow-sm transition-all duration-150 hover:bg-system-grey-400 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
						exit={{ scale: 0, opacity: 0 }}
						initial={{ scale: 0, opacity: 0 }}
						onClick={handleClear}
						transition={{ duration: 0.15, ease: "easeOut" }}
						type="button"
					>
						<IconX className="text-white" size={13} stroke={2.8} />
					</motion.button>
				)}
			</AnimatePresence>
		</form>
	);
}

export default HoneySearchBar;

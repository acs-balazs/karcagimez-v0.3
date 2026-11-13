"use client";

import {
	cloneElement,
	createContext,
	isValidElement,
	useContext,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import {
	AnimatePresence,
	motion,
	useMotionValue,
	useSpring,
	useTransform,
	useVelocity,
} from "motion/react";
import { cn } from "../../../lib/utils.js";

const variantClasses = {
	default:
		"border border-white/15 bg-system-grey-50/90 text-white shadow-2xl backdrop-blur-xl",
	outline:
		"border border-system-grey-200 bg-white text-system-grey-900 shadow-none",
};

const sizeClasses = {
	md: "rounded-md px-3.5 py-2.5 text-sm",
	lg: "rounded-lg px-5 py-4 text-base",
};

const floatingTooltipVariants = ({ variant = "default", size = "lg" } = {}) =>
	cn("font-medium", variantClasses[variant], sizeClasses[size]);

const TooltipContext = createContext(null);

export function FloatingTooltipProvider({
	children,
	className,
	variant = "default",
	size = "lg",
}) {
	const x = useMotionValue(0);
	const y = useMotionValue(0);

	const springConfig = { damping: 45, stiffness: 750 };
	const smoothX = useSpring(x, springConfig);
	const smoothY = useSpring(y, springConfig);

	const velocityX = useVelocity(smoothX);
	const velocityY = useVelocity(smoothY);

	const scaleX = useTransform(velocityX, [-1000, 0, 1000], [0.9, 1, 1.15]);
	const scaleY = useTransform(velocityY, [-1000, 0, 1000], [1.15, 1, 0.9]);

	const skewX = useTransform(velocityX, [-1000, 0, 1000], [-3, 0, 3]);
	const skewY = useTransform(velocityY, [-1000, 0, 1000], [-3, 0, 3]);

	const [isActive, setIsActive] = useState(false);
	const [content, setContent] = useState("");
	const [description, setDescription] = useState("");
	const [prices, setPrices] = useState([]);
	const [contentClassName, setContentClassName] = useState("");
	const [descriptionClassName, setDescriptionClassName] = useState("");
	const [action, setAction] = useState(null);
	const [mobileHint, setMobileHint] = useState("");
	const [target, setTarget] = useState(null);
	const tooltipRef = useRef(null);
	const lastPointerRef = useRef({ x: 0, y: 0 });

	const updatePosition = useCallback(
		(clientX, clientY) => {
			const tooltip = tooltipRef.current;
			const width = tooltip?.offsetWidth || 320;
			const height = tooltip?.offsetHeight || 180;
			const gap = 16;
			const margin = 12;
			const viewportWidth = window.innerWidth;
			const viewportHeight = window.innerHeight;
			const preferRight = clientX + gap + width <= viewportWidth - margin;
			const left = preferRight
				? clientX + gap
				: Math.max(margin, clientX - width - gap);
			const top = Math.min(
				Math.max(margin, clientY - 24),
				Math.max(margin, viewportHeight - height - margin),
			);

			x.set(left);
			y.set(top);
		},
		[x, y],
	);

	useEffect(() => {
		if (typeof window === "undefined") return undefined;

		const getZoom = () => {
			const htmlElement = document.documentElement;
			const computedZoom = window.getComputedStyle(htmlElement).zoom;
			return computedZoom ? Number.parseFloat(computedZoom) : 1;
		};

		const handleMouseMove = (e) => {
			const zoom = getZoom();
			const clientX = e.clientX / zoom;
			const clientY = e.clientY / zoom;
			lastPointerRef.current = { x: clientX, y: clientY };
			if (!target) {
				updatePosition(clientX, clientY);
			}
		};

		window.addEventListener("mousemove", handleMouseMove, { passive: true });

		return () => {
			window.removeEventListener("mousemove", handleMouseMove);
		};
	}, [target, updatePosition, x, y]);

	useLayoutEffect(() => {
		if (!isActive || !target) return;
		const rect = target.getBoundingClientRect();
		updatePosition(rect.right, rect.top + rect.height / 2);
	}, [content, isActive, target, updatePosition]);

	useEffect(() => {
		if (!isActive) return undefined;
		const reposition = () => {
			if (target) {
				const rect = target.getBoundingClientRect();
				updatePosition(rect.right, rect.top + rect.height / 2);
			} else {
				updatePosition(lastPointerRef.current.x, lastPointerRef.current.y);
			}
		};
		window.addEventListener("resize", reposition);
		window.addEventListener("scroll", reposition, true);
		return () => {
			window.removeEventListener("resize", reposition);
			window.removeEventListener("scroll", reposition, true);
		};
	}, [isActive, target, updatePosition]);

	const handleSetContent = (
		newContent,
		newDescription,
		newPrices,
		newContentClassName,
		newDescriptionClassName,
		newAction,
		newTarget,
		newMobileHint,
	) => {
		setContent(newContent);
		setDescription(newDescription || "");
		setPrices(newPrices || []);
		setContentClassName(newContentClassName || "");
		setDescriptionClassName(newDescriptionClassName || "");
		setAction(() => newAction || null);
		setTarget(newTarget || null);
		setMobileHint(newMobileHint || "");
	};

	return (
		<TooltipContext.Provider
			value={{ setContent: handleSetContent, setIsActive }}
		>
			{children}
			{typeof document !== "undefined" &&
				createPortal(
					<AnimatePresence>
						{isActive && content && (
							<motion.div
								ref={tooltipRef}
								className="pointer-events-none fixed z-50 max-w-[320px] max-[680px]:pointer-events-auto"
								style={{
									top: smoothY,
									left: smoothX,
								}}
								initial={{
									opacity: 0,
									scale: 0.8,
								}}
								animate={{
									opacity: 1,
									scale: 1,
								}}
								exit={{
									opacity: 0,
									scale: 0.8,
								}}
								transition={{
									duration: 0.15,
									ease: "easeOut",
								}}
							>
								<motion.div
									layout
									className={cn(
										floatingTooltipVariants({ variant, size }),
										className,
									)}
									style={{
										scaleX,
										scaleY,
										skewX,
										skewY,
									}}
									transition={{
										layout: {
											type: "spring",
											damping: 25,
											stiffness: 400,
										},
									}}
								>
									<motion.div
										key={content}
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										transition={{ duration: 0.15 }}
										className="flex flex-col gap-3"
									>
										<span
											className={cn(
												"whitespace-nowrap font-semibold",
												contentClassName,
											)}
										>
											{content}
										</span>

										<div className="flex items-start gap-5">
											{prices.map((price) => (
												<div
													key={price.label}
													className="flex min-w-0 flex-col gap-0.5"
												>
													<strong className="whitespace-nowrap text-xl font-bold leading-none">
														{price.value}
													</strong>
													<span className="text-xs font-normal opacity-75">
														{price.label}
													</span>
												</div>
											))}
										</div>

										{description && (
											<span
												className={cn(
													"max-w-[28ch] whitespace-normal text-sm leading-snug font-normal opacity-70",
													descriptionClassName,
												)}
											>
												{description}
											</span>
										)}
										{mobileHint && (
											<span className="text-xs font-semibold text-primary-300 md:hidden">
												{mobileHint}
											</span>
										)}
										{action && (
											<button
												className="mt-1 inline-flex items-center justify-center self-start rounded-full border border-primary-400/60 bg-primary-500 px-4 py-2 text-sm font-semibold text-system-grey-50 transition-colors hover:bg-primary-400"
												type="button"
												onClick={action}
											>
												Megnézem a mézet <span aria-hidden="true">→</span>
											</button>
										)}
									</motion.div>
								</motion.div>
							</motion.div>
						)}
					</AnimatePresence>,
					document.body,
				)}
		</TooltipContext.Provider>
	);
}

export function FloatingTooltipTrigger({
	children,
	content,
	description,
	prices,
	contentClassName,
	descriptionClassName,
	onActivate,
	mobileHint = "Koppints a részletekért",
}) {
	const context = useContext(TooltipContext);

	if (!context) {
		throw new Error(
			"FloatingTooltipTrigger must be used within FloatingTooltipProvider",
		);
	}

	const { setContent, setIsActive } = context;
	const [mobileActivated, setMobileActivated] = useState(false);
	const [pointerDown, setPointerDown] = useState(false);

	const showContent = (targetElement = null) => {
		setContent(
			content,
			description,
			prices,
			contentClassName,
			descriptionClassName,
			onActivate,
			targetElement,
			mobileHint,
		);
		setIsActive(true);
	};

	const handleTriggerClick = (event) => {
		children.props.onClick?.(event);
		if (event.defaultPrevented || !onActivate) return;

		const isMobile =
			window.matchMedia("(hover: none), (max-width: 680px)").matches;
		const isKeyboardActivation = event.detail === 0;
		if (!isKeyboardActivation && !pointerDown) return;
		if (isMobile) {
			if (mobileActivated) {
				onActivate();
				return;
			}
			setMobileActivated(true);
			showContent(event.currentTarget);
			return;
		}

		onActivate();
	};

	const handleTriggerPointerDown = (event) => {
		children.props.onPointerDown?.(event);
		if (event.defaultPrevented) return;
		setPointerDown(true);
	};

	const handleTriggerPointerUp = (event) => {
		children.props.onPointerUp?.(event);
		window.setTimeout(() => {
			setPointerDown(false);
		}, 0);
	};

	const handleTriggerPointerCancel = (event) => {
		children.props.onPointerCancel?.(event);
		setPointerDown(false);
	};

	const handleMouseLeave = () => {
		const isMobile =
			window.matchMedia("(hover: none), (max-width: 680px)").matches;
		if (isMobile) return;
		setIsActive(false);
	};

	if (!isValidElement(children)) {
		throw new Error("FloatingTooltipTrigger requires a single React element");
	}

	return cloneElement(children, {
		onMouseEnter: (event) => {
			children.props.onMouseEnter?.(event);
			showContent();
		},
		onMouseLeave: (event) => {
			children.props.onMouseLeave?.(event);
			handleMouseLeave();
		},
		onPointerDown: handleTriggerPointerDown,
		onPointerUp: handleTriggerPointerUp,
		onPointerCancel: handleTriggerPointerCancel,
		onClick: handleTriggerClick,
	});
}

export const FloatingTooltip = {
	Provider: FloatingTooltipProvider,
	Trigger: FloatingTooltipTrigger,
};

export default FloatingTooltip;

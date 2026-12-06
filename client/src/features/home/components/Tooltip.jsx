"use client";

import {
	cloneElement,
	createContext,
	isValidElement,
	useCallback,
	useContext,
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

const isMobileDevice = () =>
	typeof window !== "undefined" &&
	window.matchMedia("(hover: none), (max-width: 680px)").matches;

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
	const [data, setData] = useState({
		content: "",
		description: "",
		prices: [],
		contentClassName: "",
		descriptionClassName: "",
		action: null,
		target: null,
	});

	const tooltipRef = useRef(null);
	const lastPointerRef = useRef({ x: 0, y: 0 });

	const computeTargetPosition = useCallback((targetEl) => {
		const tooltip = tooltipRef.current;
		const width = tooltip?.offsetWidth || 240;
		const height = tooltip?.offsetHeight || 130;
		const gap = 12;
		const margin = 12;
		const viewportWidth = window.innerWidth;
		const viewportHeight = window.innerHeight;
		const rect = targetEl.getBoundingClientRect();

		const rawLeft = rect.left + rect.width / 2 - width / 2;
		const left = Math.min(
			Math.max(margin, rawLeft),
			Math.max(margin, viewportWidth - width - margin),
		);

		const spaceAbove = rect.top - margin;
		const spaceBelow = viewportHeight - rect.bottom - margin;
		const placeBelow = spaceBelow >= height + gap || spaceBelow >= spaceAbove;
		const rawTop = placeBelow ? rect.bottom + gap : rect.top - height - gap;
		const top = Math.min(
			Math.max(margin, rawTop),
			Math.max(margin, viewportHeight - height - margin),
		);

		return { left, top };
	}, []);

	const computeCursorPosition = useCallback((clientX, clientY) => {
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

		return { left, top };
	}, []);

	useEffect(() => {
		if (!isActive || data.target) return undefined;

		const getZoom = () => {
			const computedZoom = window.getComputedStyle(document.documentElement).zoom;
			return computedZoom ? Number.parseFloat(computedZoom) : 1;
		};

		const handleMouseMove = (e) => {
			const zoom = getZoom();
			const clientX = e.clientX / zoom;
			const clientY = e.clientY / zoom;
			lastPointerRef.current = { x: clientX, y: clientY };
			const { left, top } = computeCursorPosition(clientX, clientY);
			x.set(left);
			y.set(top);
		};

		window.addEventListener("mousemove", handleMouseMove, { passive: true });
		return () => window.removeEventListener("mousemove", handleMouseMove);
	}, [isActive, data.target, computeCursorPosition, x, y]);

	useLayoutEffect(() => {
		if (!isActive) return undefined;

		const el = data.target;
		if (el) {
			el.setAttribute("data-tooltip-open", "true");
			const { left, top } = computeTargetPosition(el);
			x.set(left);
			y.set(top);
			smoothX.jump(left);
			smoothY.jump(top);
		} else {
			const { left, top } = computeCursorPosition(
				lastPointerRef.current.x,
				lastPointerRef.current.y,
			);
			x.set(left);
			y.set(top);
		}

		return () => {
			el?.removeAttribute("data-tooltip-open");
		};
	}, [isActive, data, computeTargetPosition, computeCursorPosition, x, y, smoothX, smoothY]);

	useEffect(() => {
		if (!isActive) return undefined;

		const close = () => setIsActive(false);
		const handleOutsidePointer = (event) => {
			if (
				data.target?.contains(event.target) ||
				tooltipRef.current?.contains(event.target)
			) {
				return;
			}
			setIsActive(false);
		};

		window.addEventListener("resize", close);
		window.addEventListener("scroll", close, true);
		window.addEventListener("pointerdown", handleOutsidePointer, true);

		return () => {
			window.removeEventListener("resize", close);
			window.removeEventListener("scroll", close, true);
			window.removeEventListener("pointerdown", handleOutsidePointer, true);
		};
	}, [isActive, data.target]);

	const openTooltip = useCallback(
		(nextData, pointerCoords = null) => {
			if (nextData.target) {
				const { left, top } = computeTargetPosition(nextData.target);
				x.set(left);
				y.set(top);
				smoothX.jump(left);
				smoothY.jump(top);
			} else if (pointerCoords) {
				lastPointerRef.current = pointerCoords;
				const { left, top } = computeCursorPosition(pointerCoords.x, pointerCoords.y);
				x.set(left);
				y.set(top);
				if (!isActive) {
					smoothX.jump(left);
					smoothY.jump(top);
				}
			}

			setData(nextData);
			setIsActive(true);
		},
		[computeCursorPosition, computeTargetPosition, isActive, smoothX, smoothY, x, y],
	);

	const isMobileTarget = Boolean(data.target);

	return (
		<TooltipContext.Provider value={{ openTooltip, setIsActive }}>
			{children}
			{typeof document !== "undefined" &&
				createPortal(
					<AnimatePresence>
						{isActive && data.content && (
							<motion.div
								ref={tooltipRef}
								className="pointer-events-none fixed z-50 max-w-[320px] max-[680px]:pointer-events-auto"
								style={{
									top: isMobileTarget ? y : smoothY,
									left: isMobileTarget ? x : smoothX,
								}}
								initial={{ opacity: 0, scale: 0.8 }}
								animate={{ opacity: 1, scale: 1 }}
								exit={{ opacity: 0, scale: 0.8 }}
								transition={{ duration: 0.15, ease: "easeOut" }}
							>
								<motion.div
									layout={!isMobileTarget}
									className={cn(
											floatingTooltipVariants({ variant, size }),
											"relative overflow-hidden",
											className,
										)}
										style={isMobileTarget ? undefined : { scaleX, scaleY, skewX, skewY }}
									transition={{
										layout: {
											type: "spring",
											damping: 25,
											stiffness: 400,
										},
									}}
								>
									<motion.div
										key={data.content}
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										transition={{ duration: 0.15 }}
										className="flex flex-col gap-3"
									>
										<span className={cn("whitespace-nowrap font-semibold", data.contentClassName)}>{data.content}</span>

										{data.prices?.length > 0 && (
											<div className="flex items-start gap-5">
												{data.prices.map((price) => (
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
										)}

										{data.description && (
											<span
												className={cn(
													"max-w-[28ch] whitespace-normal text-sm leading-snug font-normal opacity-70 max-[680px]:hidden",
													data.descriptionClassName,
												)}
											>
												{data.description}
											</span>
										)}

										<span className="text-xs font-semibold text-primary-300 max-[680px]:hidden">Kattints a részletekért</span>

										{data.action && (
											<button
												className="mt-1 inline-flex items-center justify-center self-start rounded-full border border-primary-400/60 bg-primary-500 px-4 py-2 text-sm font-semibold text-system-grey-50 transition-colors hover:bg-primary-400 md:hidden"
												type="button"
												onClick={data.action}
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
}) {
	const context = useContext(TooltipContext);

	if (!context) {
		throw new Error(
			"FloatingTooltipTrigger must be used within FloatingTooltipProvider",
		);
	}

	const { openTooltip, setIsActive } = context;

	if (!isValidElement(children)) {
		throw new Error("FloatingTooltipTrigger requires a single React element");
	}

	return cloneElement(children, {
		onMouseEnter: (event) => {
			children.props.onMouseEnter?.(event);
			if (isMobileDevice()) return;
			openTooltip(
				{
					content,
					description: description || "",
					prices: prices || [],
					contentClassName: contentClassName || "",
					descriptionClassName: descriptionClassName || "",
					action: onActivate || null,
					target: null,
				},
				{ x: event.clientX, y: event.clientY },
			);
		},
		onMouseLeave: (event) => {
			children.props.onMouseLeave?.(event);
			if (isMobileDevice()) return;
			setIsActive(false);
		},
		onClick: (event) => {
			children.props.onClick?.(event);
			if (event.defaultPrevented || !onActivate) return;

			if (isMobileDevice()) {
				openTooltip({
					content,
					description: description || "",
					prices: prices || [],
					contentClassName: contentClassName || "",
					descriptionClassName: descriptionClassName || "",
					action: onActivate,
					target: event.currentTarget,
				});
				return;
			}

			onActivate();
		},
	});
}

export const FloatingTooltip = {
	Provider: FloatingTooltipProvider,
	Trigger: FloatingTooltipTrigger,
};

export default FloatingTooltip;

import {
	KeyboardSensor,
	PointerSensor,
	closestCenter,
	pointerWithin,
	rectIntersection,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

export const DEFAULT_DROP_ANIMATION = {
	duration: 180,
	easing: "cubic-bezier(0.2, 0, 0, 1)",
};

export function useAdminDndSensors(distance = 6) {
	return useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);
}

export function pointerFirstCollision(args) {
	const pointerCollisions = pointerWithin(args);
	if (pointerCollisions.length > 0) return pointerCollisions;
	const rectCollisions = rectIntersection(args);
	if (rectCollisions.length > 0) return rectCollisions;
	return closestCenter(args);
}

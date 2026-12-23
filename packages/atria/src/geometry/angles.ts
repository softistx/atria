export const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

export const clamp = (value: number, min: number, max: number): number =>
	Math.min(max, Math.max(min, value));

/** The same yaw within -180..180; values already there are left as they are. */
export function wrapYaw(yaw: number): number {
	if (yaw >= -180 && yaw <= 180) return yaw;
	return ((((yaw + 180) % 360) + 360) % 360) - 180;
}

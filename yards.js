// Everyone waits in front of their own building. Local +z leads out of the door
// and +x runs along the wall, so one layout works for all three building types.
const porch = {barn:7.3, mill:5.9};

export function yard(place, side, out) {
  const angle = place.object.rotation.y;
  const forward = (porch[place.type] ?? 5.7)+out;
  return {
    x:place.x+side*Math.cos(angle)+forward*Math.sin(angle),
    z:place.z-side*Math.sin(angle)+forward*Math.cos(angle)
  };
}

export const doorstep = place => yard(place,1.05,0);

// The basket points at the person while the bike stands parallel to the wall.
export function parking(place) {
  return {...yard(place,-1.35,.95), heading:Math.PI/2-place.object.rotation.y};
}

import type { Object3D } from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

/** A concept's name as HTML pinned just under its node: the same readable size however far the camera is. */
export function makeLabel(text: string): CSS2DObject {
  const el = document.createElement("div");
  el.className = "map-label";
  el.textContent = text;
  const label = new CSS2DObject(el);
  label.center.set(0.5, 0); // top-centre of the text sits on the point below the node
  label.position.set(0, -6.5, 0);
  return label;
}

/**
 * Hangs a label on a concept's group, and takes the label's HTML away with the group. The map library drops
 * only the group when it rebuilds a concept, and the label layer moves only the labels it still finds in the
 * scene: a label left behind would stay frozen on screen.
 */
export function attachLabel(group: Object3D, label: CSS2DObject, onRemoved?: () => void) {
  group.add(label);
  group.addEventListener("removed", () => {
    label.element.remove();
    onRemoved?.();
  });
}

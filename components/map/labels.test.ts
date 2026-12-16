import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { attachLabel } from "./labels";

// No DOM in these tests: a stand-in for the label's <div> with just what three.js and attachLabel touch.
function fakeElement() {
  return { style: {}, setAttribute() {}, remove: vi.fn() };
}

function conceptOnMap(onRemoved?: () => void) {
  const el = fakeElement();
  const scene = new THREE.Scene();
  const group = new THREE.Group();
  attachLabel(group, new CSS2DObject(el as unknown as HTMLElement), onRemoved);
  scene.add(group);
  return { el, scene, group };
}

describe("attachLabel", () => {
  // Breaks if the label's HTML is not removed with its group: the map library drops only the group, and the
  // label layer then left a frozen copy of every label on screen each time the concepts were rebuilt.
  it("removes the label's HTML when the map drops the concept", () => {
    const { el, scene, group } = conceptOnMap();
    scene.remove(group);
    expect(el.remove).toHaveBeenCalledTimes(1);
  });

  // Breaks if the HTML is removed too early (say, when the concept is added), which would blank every label.
  it("keeps the label while the concept is on the map", () => {
    const { el, group } = conceptOnMap();
    expect(el.remove).not.toHaveBeenCalled();
    expect(group.children).toHaveLength(1);
  });

  // Breaks if the map isn't told, so it would keep sorting and measuring labels that no longer exist.
  it("tells the map once the concept is gone", () => {
    const gone = vi.fn();
    const { scene, group } = conceptOnMap(gone);
    expect(gone).not.toHaveBeenCalled();
    scene.remove(group);
    expect(gone).toHaveBeenCalledTimes(1);
  });
});

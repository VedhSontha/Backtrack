export type Mastery = "untested" | "green" | "amber" | "gap";

export interface MapNode {
  id: string;
  name: string;
  summary: string;
  pages: number[];
  fromNotes: boolean;
}

/** source = the prerequisite, target = the concept that depends on it. */
export interface MapLink {
  source: string;
  target: string;
  strength: number;
}

export interface Graph {
  nodes: MapNode[];
  links: MapLink[];
}

export interface ConceptMap extends Graph {
  id: string;
  subjectId: string;
  title: string;
}

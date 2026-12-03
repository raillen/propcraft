export type DesignStyleId =
  | 'neutral'
  | 'atompunk'
  | 'steampunk'
  | 'cyberpunk'
  | 'solarpunk'
  | 'dieselpunk'
  | 'cassette-futurism'
  | 'biopunk'
  | 'clockpunk'
  | 'clean-futurism'
  | 'industrial-sci-fi'
  | 'y2k-futurism'
  | 'scrap-punk'
  | 'art-deco'
  | 'art-nouveau'
  | 'brutalism'
  | 'bauhaus'
  | 'mid-century-modern'
  | 'memphis-design'
  | 'scandinavian'
  | 'japandi'
  | 'baroque-rococo'
  | 'gothic'
  | 'industrial'
  | 'rustic-farmhouse'
  | 'brazilian-modernism'
  | 'medieval'
  | 'high-fantasy'
  | 'elven'
  | 'dwarven'
  | 'dark-fantasy'
  | 'fairy-fantasy'
  | 'ancient-mythological'
  | 'magipunk'
  | 'aquatic-atlantean';

export interface MaterialSlotOverride {
  readonly baseColor?: string;
  readonly roughness?: number;
  readonly metalness?: number;
  readonly wear?: number;
  readonly rust?: number;
  readonly finish?: 'matte' | 'satin' | 'gloss' | 'raw';
}

export interface ComponentInstanceDescriptor {
  readonly id: string;
  readonly type: string;
  readonly version: number;
  readonly attachmentId: string;
  readonly enabled: boolean;
  readonly isRequired?: boolean;
}

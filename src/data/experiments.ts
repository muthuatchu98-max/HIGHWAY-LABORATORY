import { ExperimentCategoryId, ExperimentDefinition } from '../types/lab';
import { EXPERIMENTS_PART_1 } from './experimentsPart1';
import { EXPERIMENTS_PART_2 } from './experimentsPart2';

export const EXPERIMENTS: ExperimentDefinition[] = [
  ...EXPERIMENTS_PART_1,
  ...EXPERIMENTS_PART_2,
];

export const EXPERIMENT_CATEGORIES: {
  id: ExperimentCategoryId;
  roman: string;
  label: string;
  shortLabel: string;
  description: string;
  image: string;
}[] = [
  {
    id: 'aggregates',
    roman: 'I',
    label: 'Tests on Aggregates',
    shortLabel: 'Aggregates',
    description: 'Mechanical hardness, shock toughness, specific gravity, and water absorption tests on road-building stone.',
    image: '/src/assets/images/category_aggregates_1798439759332.jpg',
  },
  {
    id: 'bitumen',
    roman: 'II',
    label: 'Tests on Bitumen',
    shortLabel: 'Bitumen',
    description: 'Consistency, thermal softening, tensile ductility, efflux viscosity, and pycnometer density characterization.',
    image: '/src/assets/images/category_bitumen_1798439758132.jpg',
  },
  {
    id: 'mixes',
    roman: 'III',
    label: 'Tests on Bituminous Mixes',
    shortLabel: 'Bituminous Mixes',
    description: 'Marshall stability mix design, moisture stripping resistance, and solvent centrifuge binder extraction.',
    image: '/src/assets/images/category_mixes_1798439759904.jpg',
  },
];

export const HERO_LAB_IMAGE = '/src/assets/images/hero_highway_lab_1798439758338.jpg';

export function getExperimentById(id: string): ExperimentDefinition {
  return EXPERIMENTS.find((e) => e.id === id) || EXPERIMENTS[0];
}

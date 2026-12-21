export const businessCategories = [
  { value: 'HAIR_AND_BEAUTY', label: 'Hair & Beauty' },
  { value: 'HEALTH_AND_WELLNESS', label: 'Health & Wellness' },
  { value: 'FITNESS_AND_TRAINING', label: 'Fitness & Training' },
  { value: 'CONSULTING', label: 'Consulting' },
  { value: 'AUTO_SERVICES', label: 'Auto Service' },
];

export function categoryLabel(value: string) {
  return businessCategories.find((category) => category.value === value)?.label;
}

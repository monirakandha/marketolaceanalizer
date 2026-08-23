export const ModifierDictionaries = {
  commercial: ['best', 'top', 'premium', 'professional', 'affordable'],
  transactional: ['buy', 'deal', 'sale', 'discount'],
  attributes: ['small', 'large', 'portable', 'wireless', 'rechargeable', 'waterproof'],
  audience: ['men', 'women', 'kids', 'students', 'professionals'],
  useCase: ['home', 'office', 'travel', 'gaming', 'outdoor'],
  problem: ['replacement', 'repair', 'solution'],
  compatibility: ['for iphone', 'for android', 'for pc', 'for mac']
};

/**
 * Ensures we do not blindly prepend every modifier to every seed.
 * Only keeps semantically relevant combinations based on the core product data.
 */
export function getSemanticallyRelevantModifiers(
  seed: string, 
  listingTextContext: string
): { attributes: string[], contexts: string[] } {
  const normalizedContext = listingTextContext.toLowerCase();
  const normalizedSeed = seed.toLowerCase();

  const attributes: string[] = [];
  const contexts: string[] = [];

  // Always include basic commercial/transactional intent if appropriate for a marketplace
  attributes.push(...ModifierDictionaries.commercial);
  attributes.push(...ModifierDictionaries.transactional);

  // Check relevance for Attributes
  ModifierDictionaries.attributes.forEach(attr => {
    // If the product text mentions wireless or rechargeable, it's relevant to use these modifiers
    if (normalizedContext.includes(attr) || normalizedSeed.includes(attr)) {
      attributes.push(attr);
    }
  });

  // Check relevance for Audience
  ModifierDictionaries.audience.forEach(aud => {
    if (normalizedContext.includes(aud) || normalizedSeed.includes(aud)) {
      contexts.push(aud);
    }
  });

  // Check relevance for Use Case
  ModifierDictionaries.useCase.forEach(uc => {
    if (normalizedContext.includes(uc) || normalizedSeed.includes(uc)) {
      contexts.push(uc);
    }
  });

  // Check relevance for Problem / Solution
  ModifierDictionaries.problem.forEach(prob => {
    if (normalizedContext.includes(prob) || normalizedSeed.includes(prob)) {
      attributes.push(prob);
    }
  });

  // Check relevance for Compatibility
  ModifierDictionaries.compatibility.forEach(comp => {
    // Usually compatibility is heavily mentioned in descriptions or titles for parts
    const rawComp = comp.replace('for ', '');
    if (normalizedContext.includes(rawComp) || normalizedSeed.includes(rawComp)) {
      contexts.push(comp.replace('for ', '')); // we will add "for {ctx}" in combinations
    }
  });

  return {
    attributes: Array.from(new Set(attributes)),
    contexts: Array.from(new Set(contexts))
  };
}

/**
 * The name our scripts give when they ask Wikimedia (Commons, Wikipedia, Wikidata) for something.
 * Their policy wants a descriptive name with a contact: https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy
 * The contact is the app's public address; never put an email address here.
 */
export const userAgent = (task: string) => `GeneralKnowledgeApp/1.0 (https://frosty-forest-games.github.io/general-knowledge/; non-commercial learning app; ${task})`

export interface GeneratedJson {
  value: unknown;
  modelName: string;
}

export interface JsonGenerator {
  generateJson(prompt: string, schema: object): Promise<GeneratedJson>;
}

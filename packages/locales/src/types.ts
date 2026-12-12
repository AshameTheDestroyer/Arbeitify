export type LocaleDir = "ltr" | "rtl";

export type LocaleDefinition = {
    code: string;
    name: string;
    nativeName: string;
    dir: LocaleDir;
    required: boolean;
    enabled: boolean;
    fallbacks: string[];
};

export type LocaleManifest = {
    defaultLanguage: string;
    languages: LocaleDefinition[];
};

export type CatalogTree = Record<string, Record<string, string>>;

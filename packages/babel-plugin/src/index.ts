export interface RozeniteUiDriverBabelPluginOptions {
  readonly enabled?: boolean;
  readonly includeNodeModules?: boolean;
}

export const RUNTIME_PACKAGE_NAME = "rozenite-ui-driver-runtime";

export const SUPPORTED_COMPONENTS = {
  Pressable: "InstrumentedPressable",
  TouchableOpacity: "InstrumentedTouchableOpacity",
  TouchableHighlight: "InstrumentedTouchableHighlight",
  TouchableWithoutFeedback: "InstrumentedTouchableWithoutFeedback",
  TextInput: "InstrumentedTextInput",
  Switch: "InstrumentedSwitch",
} as const;

type SupportedComponentName = keyof typeof SUPPORTED_COMPONENTS;
type RuntimeComponentName = (typeof SUPPORTED_COMPONENTS)[SupportedComponentName];

const RUNTIME_COMPONENT_NAMES = new Set<RuntimeComponentName>(
  Object.values(SUPPORTED_COMPONENTS),
);

interface BindingPath {
  readonly parentPath?: NodePath | null;
  isImportSpecifier(): boolean;
}

interface NodePath {
  readonly node: any;
  readonly parentPath?: NodePath | null;
  readonly scope: {
    getBinding(name: string): { path: BindingPath } | undefined;
  };
  get(name: string): NodePath[];
  isImportDeclaration(): boolean;
  isImportNamespaceSpecifier(): boolean;
  isImportSpecifier(): boolean;
  pushContainer(name: string, value: unknown): NodePath[];
  insertAfter(value: unknown): NodePath[];
  unshiftContainer(name: string, value: unknown): NodePath[];
}

interface BabelTypesApi {
  identifier(name: string): unknown;
  importDeclaration(specifiers: unknown[], source: unknown): unknown;
  importSpecifier(local: unknown, imported: unknown): unknown;
  isIdentifier(value: unknown): value is { name: string };
  isJSXAttribute(value: unknown): value is { name: unknown };
  isJSXIdentifier(
    value: unknown,
    options?: { name?: string },
  ): value is { name: string };
  isJSXMemberExpression(value: unknown): value is {
    object: unknown;
    property: unknown;
  };
  jsxIdentifier(name: string): unknown;
  stringLiteral(value: string): unknown;
}

interface FileTransformState {
  readonly programPath: NodePath;
  readonly reactNativeBindings: Map<string, RuntimeComponentName>;
  readonly reactNativeNamespaces: Set<string>;
  readonly runtimeImports: Map<RuntimeComponentName, string>;
  runtimeImportPath?: NodePath;
}

interface TransformState {
  readonly file?: {
    readonly opts?: {
      readonly filename?: string;
    };
  };
  readonly filename?: string;
  rozeniteUiDriver?: FileTransformState;
}

function getFilename(state: TransformState): string | undefined {
  return state.filename ?? state.file?.opts?.filename;
}

function shouldTransformFile(
  filename: string | undefined,
  options: RozeniteUiDriverBabelPluginOptions,
): boolean {
  if (options.enabled === false) {
    return false;
  }

  if (options.includeNodeModules) {
    return true;
  }

  return !filename?.includes("/node_modules/") && !filename?.includes("\\node_modules\\");
}

interface PluginObj<TState> {
  readonly name: string;
  readonly visitor: {
    readonly Program: {
      readonly enter: (programPath: NodePath, state: TState) => void;
    };
    readonly JSXElement: (path: NodePath, state: TState) => void;
  };
}

function isSupportedComponentName(value: string): value is SupportedComponentName {
  return value in SUPPORTED_COMPONENTS;
}

function isRuntimeComponentName(value: string): value is RuntimeComponentName {
  return RUNTIME_COMPONENT_NAMES.has(value as RuntimeComponentName);
}

function getImportedName(imported: { type: string; name?: string; value?: string }) {
  return imported.type === "Identifier" ? imported.name ?? "" : imported.value ?? "";
}

function hasExplicitTestId(
  openingElement: { attributes: unknown[] },
  t: BabelTypesApi,
): boolean {
  return openingElement.attributes.some(
    (attribute) =>
      t.isJSXAttribute(attribute) &&
      t.isJSXIdentifier(attribute.name, { name: "testID" }),
  );
}

function collectFileTransformState(
  programPath: NodePath,
  t: BabelTypesApi,
): FileTransformState {
  const reactNativeBindings = new Map<string, RuntimeComponentName>();
  const reactNativeNamespaces = new Set<string>();
  const runtimeImports = new Map<RuntimeComponentName, string>();
  let runtimeImportPath: NodePath | undefined;

  for (const statementPath of programPath.get("body")) {
    if (!statementPath.isImportDeclaration()) {
      continue;
    }

    if (
      statementPath.node.source.value === "react-native" &&
      statementPath.node.importKind !== "type"
    ) {
      for (const specifierPath of statementPath.get("specifiers")) {
        if (specifierPath.isImportNamespaceSpecifier()) {
          reactNativeNamespaces.add(specifierPath.node.local.name);
          continue;
        }

        if (
          !specifierPath.isImportSpecifier() ||
          specifierPath.node.importKind === "type"
        ) {
          continue;
        }

        const importedName = getImportedName(specifierPath.node.imported);

        if (isSupportedComponentName(importedName)) {
          reactNativeBindings.set(
            specifierPath.node.local.name,
            SUPPORTED_COMPONENTS[importedName],
          );
        }
      }

      continue;
    }

    if (
      statementPath.node.source.value !== RUNTIME_PACKAGE_NAME ||
      statementPath.node.importKind === "type"
    ) {
      continue;
    }

    if (!runtimeImportPath) {
      runtimeImportPath = statementPath;
    }

    for (const specifierPath of statementPath.get("specifiers")) {
      if (
        !specifierPath.isImportSpecifier() ||
        specifierPath.node.importKind === "type"
      ) {
        continue;
      }

      const importedName = getImportedName(specifierPath.node.imported);

      if (isRuntimeComponentName(importedName)) {
        runtimeImports.set(importedName, specifierPath.node.local.name);
      }
    }
  }

  return {
    programPath,
    reactNativeBindings,
    reactNativeNamespaces,
    runtimeImports,
    runtimeImportPath,
  };
}

function resolveRuntimeComponentName(
  name: unknown,
  fileState: FileTransformState,
  t: BabelTypesApi,
): RuntimeComponentName | undefined {
  if (t.isJSXIdentifier(name)) {
    return fileState.reactNativeBindings.get(name.name);
  }

  if (
    !t.isJSXMemberExpression(name) ||
    !t.isJSXIdentifier(name.object) ||
    !t.isJSXIdentifier(name.property) ||
    !fileState.reactNativeNamespaces.has(name.object.name) ||
    !isSupportedComponentName(name.property.name)
  ) {
    return undefined;
  }

  return SUPPORTED_COMPONENTS[name.property.name];
}

function insertRuntimeImport(
  programPath: NodePath,
  importDeclaration: unknown,
): NodePath | undefined {
  const importPaths = programPath
    .get("body")
    .filter((statementPath) => statementPath.isImportDeclaration());

  if (importPaths.length === 0) {
    return programPath.unshiftContainer("body", importDeclaration)[0];
  }

  return importPaths[importPaths.length - 1]?.insertAfter(importDeclaration)[0];
}

function ensureRuntimeImport(
  fileState: FileTransformState,
  runtimeComponentName: RuntimeComponentName,
  t: BabelTypesApi,
): string | undefined {
  const existingLocalName = fileState.runtimeImports.get(runtimeComponentName);

  if (existingLocalName) {
    return existingLocalName;
  }

  const existingBinding = fileState.programPath.scope.getBinding(runtimeComponentName);

  if (existingBinding) {
    return undefined;
  }

  const specifier = t.importSpecifier(
    t.identifier(runtimeComponentName),
    t.identifier(runtimeComponentName),
  );

  if (fileState.runtimeImportPath) {
    fileState.runtimeImportPath.pushContainer("specifiers", specifier);
  } else {
    fileState.runtimeImportPath = insertRuntimeImport(
      fileState.programPath,
      t.importDeclaration([specifier], t.stringLiteral(RUNTIME_PACKAGE_NAME)),
    );
  }

  fileState.runtimeImports.set(runtimeComponentName, runtimeComponentName);

  return runtimeComponentName;
}

export default function rozeniteUiDriverBabelPlugin(
  babel: { types: BabelTypesApi },
  options: RozeniteUiDriverBabelPluginOptions = {},
): PluginObj<TransformState> {
  const t = babel.types;

  return {
    name: "@rozenite-ui-driver/babel-plugin",
    visitor: {
      Program: {
        enter(programPath, state) {
          state.rozeniteUiDriver =
            shouldTransformFile(getFilename(state), options)
              ? collectFileTransformState(programPath, t)
              : undefined;
        },
      },
      JSXElement(path, state) {
        const fileState = state.rozeniteUiDriver;

        if (!fileState || !hasExplicitTestId(path.node.openingElement, t)) {
          return;
        }

        const runtimeComponentName = resolveRuntimeComponentName(
          path.node.openingElement.name,
          fileState,
          t,
        );

        if (!runtimeComponentName) {
          return;
        }

        const runtimeLocalName = ensureRuntimeImport(
          fileState,
          runtimeComponentName,
          t,
        );

        if (!runtimeLocalName) {
          return;
        }

        path.node.openingElement.name = t.jsxIdentifier(runtimeLocalName);

        if (path.node.closingElement) {
          path.node.closingElement.name = t.jsxIdentifier(runtimeLocalName);
        }
      },
    },
  };
}

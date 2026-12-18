const TELUGU_RE = /[\u0C00-\u0C7F]/;

function exprContainsTeluguLang(node) {
  if (!node) return false;
  if (node.type === "Literal") {
    return node.value === "te";
  }
  if (node.type === "ConditionalExpression") {
    return (
      exprContainsTeluguLang(node.consequent) ||
      exprContainsTeluguLang(node.alternate)
    );
  }
  if (node.type === "LogicalExpression") {
    return (
      exprContainsTeluguLang(node.left) || exprContainsTeluguLang(node.right)
    );
  }
  if (node.type === "Identifier") {
    return node.name === "language" || node.name === "locale";
  }
  return false;
}

function hasTeluguLangAttribute(openingElement) {
  if (!openingElement || !Array.isArray(openingElement.attributes)) {
    return false;
  }
  for (const attr of openingElement.attributes) {
    if (
      attr.type !== "JSXAttribute" ||
      attr.name?.type !== "JSXIdentifier" ||
      attr.name.name !== "lang"
    ) {
      continue;
    }
    if (!attr.value) continue;
    if (attr.value.type === "Literal" && attr.value.value === "te") {
      return true;
    }
    if (
      attr.value.type === "JSXExpressionContainer" &&
      exprContainsTeluguLang(attr.value.expression)
    ) {
      return true;
    }
  }
  return false;
}

function isTeluguTextElement(openingElement) {
  return (
    openingElement?.name?.type === "JSXIdentifier" &&
    openingElement.name.name === "TeluguText"
  );
}

function isInsideTeluguLangScope(node) {
  let current = node.parent;
  while (current) {
    if (current.type === "JSXElement") {
      const opening = current.openingElement;
      if (isTeluguTextElement(opening) || hasTeluguLangAttribute(opening)) {
        return true;
      }
    }
    current = current.parent;
  }
  return false;
}

export const requireTeluguLangRule = {
  meta: {
    type: "problem",
    docs: {
      description:
        'Require Telugu Unicode literals in TSX files to be wrapped in <TeluguText> or an element with lang="te" (WCAG 2.2 SC 3.1.2).',
    },
    schema: [],
    messages: {
      missingTeluguLang:
        'Telugu text in TSX must be wrapped in <TeluguText> or an element with lang="te" (WCAG 2.2 SC 3.1.2).',
    },
  },
  create(context) {
    function checkNode(node, text) {
      if (typeof text !== "string" || !TELUGU_RE.test(text)) {
        return;
      }
      if (!isInsideTeluguLangScope(node)) {
        context.report({
          node,
          messageId: "missingTeluguLang",
        });
      }
    }

    return {
      JSXText(node) {
        checkNode(node, node.value);
      },
      Literal(node) {
        if (typeof node.value === "string") {
          checkNode(node, node.value);
        }
      },
      TemplateElement(node) {
        checkNode(node, node.value?.raw ?? "");
      },
    };
  },
};

export const teluguLangGuardPlugin = {
  rules: {
    "require-telugu-lang": requireTeluguLangRule,
  },
};

// TextMate rules for the Caddyfile syntax used by FrankenPHP. Keep the original
// language ID for the rendered block, its copy button and the Markdown export.
export const caddyfile = {
  name: "caddyfile",
  scopeName: "source.caddyfile",
  patterns: [
    { name: "comment.line.number-sign", match: "(?:^|\\s)#.*$" },
    {
      name: "string.quoted.double",
      begin: '"',
      end: '"',
      patterns: [
        { name: "constant.character.escape", match: "\\\\." },
        { include: "#placeholder" },
      ],
    },
    { include: "#placeholder" },
    { name: "entity.name.function", match: "\\([\\w.-]+\\)" },
    { name: "entity.name.tag", match: "@[\\w.-]+" },
    { name: "constant.language", match: "\\b(?:on|off|true|false)\\b" },
    { name: "constant.numeric", match: "\\b\\d+(?:\\.\\d+)*\\b" },
    { name: "keyword.control", match: "^\\s*[A-Za-z_][\\w-]*(?=\\s|$)" },
  ],
  repository: {
    placeholder: {
      name: "variable.parameter",
      match: "\\{\\$?[\\w.-]+(?::[^{}\\n]*)?\\}",
    },
  },
};

import { Code2, GraduationCap, Mail, Megaphone, FolderKanban } from "lucide-react";

export const MODULES = {
  coding: { to: "/coding", title: "Coding Assistant", icon: Code2, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950", desc: "Find bugs, fix code, score quality, generate tests" },
  mentor: { to: "/mentor", title: "Mentor Mode", icon: GraduationCap, color: "text-blue-600 bg-blue-50 dark:bg-blue-950", desc: "Learn step by step with hints" },
  email: { to: "/email", title: "Email Simulator", icon: Mail, color: "text-green-600 bg-green-50 dark:bg-green-950", desc: "Cold emails, A/B tests, reply simulation" },
  content: { to: "/content", title: "LinkedIn Generator", icon: Megaphone, color: "text-sky-600 bg-sky-50 dark:bg-sky-950", desc: "LinkedIn, Twitter & email drafts" },
  projects: { to: "/projects", title: "Project Builder", icon: FolderKanban, color: "text-orange-600 bg-orange-50 dark:bg-orange-950", desc: "Folder structure, files & steps" },
};

export const plans = [
  {
    name: "Básico",
    price: "49",
    description: "Para casas iniciando a organização digital.",
    users: "30 usuários",
    storage: "500 MB",
    features: [
      "Membros e permissões",
      "Estudos e categorias",
      "Cronogramas",
      "Mensalidades"
    ]
  },
  {
    name: "Profissional",
    price: "99",
    description: "Para casas com rotina ativa e equipe de gestão.",
    users: "100 usuários",
    storage: "2 GB",
    featured: true,
    features: [
      "Todos os recursos do Básico",
      "Pontos cantados",
      "Amaci e deitadas",
      "Comunicados internos"
    ]
  },
  {
    name: "Premium",
    price: "199",
    description: "Para casas maiores com maior volume de dados.",
    users: "Usuários ilimitados",
    storage: "10 GB",
    features: [
      "Todos os recursos do Profissional",
      "Notificações avançadas",
      "Limites ampliados",
      "Prioridade operacional"
    ]
  }
] as const;

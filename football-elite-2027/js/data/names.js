// Nomes por nacionalidade (todos os atletas são fictícios, gerados aleatoriamente).
export const NATIONS = {
  BRA: { name: 'Brasil', flag: ['#009c3b', '#ffdf00', '#002776'], skin: [1, 2, 3, 4, 5, 6], hair: [0, 1, 2, 3] },
  ARG: { name: 'Argentina', flag: ['#74acdf', '#ffffff', '#74acdf'], skin: [0, 1, 2, 3], hair: [0, 1, 2, 3] },
  URU: { name: 'Uruguai', flag: ['#0038a8', '#ffffff', '#0038a8'], skin: [0, 1, 2, 3], hair: [0, 1, 2] },
  COL: { name: 'Colômbia', flag: ['#fcd116', '#003893', '#ce1126'], skin: [1, 2, 3, 4, 5], hair: [0, 1, 2] },
  ENG: { name: 'Inglaterra', flag: ['#ffffff', '#ce1124', '#ffffff'], skin: [0, 0, 1, 2, 5, 6], hair: [1, 2, 3, 4, 5] },
  ESP: { name: 'Espanha', flag: ['#aa151b', '#f1bf00', '#aa151b'], skin: [0, 1, 1, 2, 3], hair: [0, 1, 2, 3] },
  POR: { name: 'Portugal', flag: ['#006600', '#ff0000', '#ff0000'], skin: [0, 1, 2, 3, 5], hair: [0, 1, 2] },
  FRA: { name: 'França', flag: ['#0055a4', '#ffffff', '#ef4135'], skin: [0, 1, 3, 5, 6, 7], hair: [0, 1, 2, 4] },
  GER: { name: 'Alemanha', flag: ['#000000', '#dd0000', '#ffce00'], skin: [0, 0, 1, 2, 5], hair: [1, 2, 3, 4, 5] },
  ITA: { name: 'Itália', flag: ['#009246', '#ffffff', '#ce2b37'], skin: [0, 1, 2], hair: [0, 1, 2] },
  NED: { name: 'Holanda', flag: ['#ae1c28', '#ffffff', '#21468b'], skin: [0, 0, 1, 5, 6], hair: [1, 3, 4, 5] },
  NGA: { name: 'Nigéria', flag: ['#008751', '#ffffff', '#008751'], skin: [5, 6, 7], hair: [0, 1] },
  SEN: { name: 'Senegal', flag: ['#00853f', '#fdef42', '#e31b23'], skin: [6, 7], hair: [0, 1] },
  JPN: { name: 'Japão', flag: ['#ffffff', '#bc002d', '#ffffff'], skin: [0, 1], hair: [0, 1] },
};

const N = {
  BRA: {
    first: ['Gabriel', 'Lucas', 'Matheus', 'Rafael', 'Thiago', 'Bruno', 'Felipe', 'Diego', 'Vinícius', 'Caio', 'Renan', 'Igor', 'Júlio', 'Danilo', 'Éverton', 'Wesley', 'Murilo', 'Henrique', 'Pedro', 'João', 'Gustavo', 'André', 'Leandro', 'Douglas', 'Rodrigo', 'Fábio', 'Marcelo', 'Otávio', 'Davi', 'Kauã', 'Yuri', 'Luan', 'Alisson', 'Emerson', 'Breno', 'Nathan'],
    last: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Lima', 'Araújo', 'Fernandes', 'Carvalho', 'Gomes', 'Martins', 'Rocha', 'Ribeiro', 'Barbosa', 'Teixeira', 'Moreira', 'Cardoso', 'Mendes', 'Freitas', 'Batista', 'Monteiro', 'Vieira', 'Pinheiro', 'Campos', 'Moura', 'Duarte', 'Azevedo', 'Brandão', 'Sampaio', 'Queiroz'],
  },
  ARG: {
    first: ['Santiago', 'Matías', 'Nicolás', 'Facundo', 'Lautaro', 'Agustín', 'Joaquín', 'Franco', 'Tomás', 'Valentín', 'Emiliano', 'Gonzalo', 'Ezequiel', 'Leandro', 'Maximiliano'],
    last: ['González', 'Rodríguez', 'Fernández', 'López', 'Martínez', 'Pérez', 'Gómez', 'Sosa', 'Romero', 'Benítez', 'Acosta', 'Medina', 'Herrera', 'Aguirre', 'Correa', 'Ledesma', 'Quiroga'],
  },
  URU: {
    first: ['Facundo', 'Federico', 'Rodrigo', 'Diego', 'Nicolás', 'Maximiliano', 'Agustín', 'Brian', 'Mathías', 'Santiago'],
    last: ['Pereira', 'Suárez', 'Cáceres', 'Olivera', 'Viña', 'Bentancur', 'Rodríguez', 'Méndez', 'Silva', 'Núñez', 'Vecino', 'Arocena'],
  },
  COL: {
    first: ['Juan', 'Carlos', 'Andrés', 'Jhon', 'Duván', 'Yerry', 'Wilmar', 'Davinson', 'Mateus', 'Jefferson', 'Luis', 'Camilo'],
    last: ['Rodríguez', 'Cuadrado', 'Arias', 'Mina', 'Sánchez', 'Muriel', 'Zapata', 'Uribe', 'Lerma', 'Borja', 'Valencia', 'Mosquera'],
  },
  ENG: {
    first: ['James', 'Oliver', 'Harry', 'Jack', 'George', 'Charlie', 'Thomas', 'Jacob', 'Alfie', 'Mason', 'Callum', 'Ryan', 'Kieran', 'Declan', 'Liam', 'Connor', 'Ethan', 'Lewis', 'Jordan', 'Aaron', 'Reece', 'Tyrone', 'Marcus', 'Ben', 'Sam', 'Joe'],
    last: ['Smith', 'Jones', 'Taylor', 'Brown', 'Williams', 'Wilson', 'Johnson', 'Davies', 'Robinson', 'Wright', 'Thompson', 'Evans', 'Walker', 'White', 'Roberts', 'Green', 'Hall', 'Wood', 'Jackson', 'Clarke', 'Hughes', 'Turner', 'Hill', 'Cooper', 'Ward', 'Morris', 'Ashworth', 'Fletcher', 'Barnes', 'Pritchard'],
  },
  ESP: {
    first: ['Alejandro', 'Pablo', 'Sergio', 'Javier', 'Daniel', 'Adrián', 'Álvaro', 'Diego', 'Iker', 'Marcos', 'Rubén', 'Raúl', 'Hugo', 'Mario', 'Óscar', 'Jorge', 'Andrés', 'Íñigo', 'Unai', 'Gonzalo', 'Pedro', 'Carlos', 'Mikel', 'Aitor'],
    last: ['García', 'Martínez', 'López', 'Sánchez', 'Pérez', 'Gómez', 'Fernández', 'Ruiz', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Navarro', 'Torres', 'Domínguez', 'Vázquez', 'Ramos', 'Gil', 'Serrano', 'Molina', 'Ortega', 'Delgado', 'Castro', 'Iturra', 'Echeverría'],
  },
  POR: {
    first: ['João', 'Diogo', 'Rúben', 'Bernardo', 'Nuno', 'Gonçalo', 'Tiago', 'Rafael', 'Francisco', 'Vitinha', 'Pedro', 'Ricardo'],
    last: ['Silva', 'Costa', 'Fernandes', 'Neves', 'Mendes', 'Dias', 'Cancelo', 'Leão', 'Ramos', 'Pinto', 'Moutinho', 'Carvalho', 'Guerreiro'],
  },
  FRA: {
    first: ['Antoine', 'Hugo', 'Lucas', 'Théo', 'Kylian', 'Ousmane', 'Raphaël', 'Adrien', 'Benjamin', 'Jules', 'Aurélien', 'Mattéo', 'Ibrahima', 'Moussa'],
    last: ['Martin', 'Bernard', 'Dubois', 'Laurent', 'Moreau', 'Lefèvre', 'Girard', 'Mercier', 'Blanc', 'Kanté', 'Diaby', 'Camara', 'Traoré', 'Fofana', 'Lemaire'],
  },
  GER: {
    first: ['Leon', 'Jonas', 'Lukas', 'Niklas', 'Florian', 'Kai', 'Timo', 'Julian', 'Felix', 'Maximilian', 'Jamal', 'Serge'],
    last: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Wagner', 'Becker', 'Hoffmann', 'Schulz', 'Koch', 'Richter', 'Krämer', 'Brandt'],
  },
  ITA: {
    first: ['Lorenzo', 'Federico', 'Alessandro', 'Marco', 'Matteo', 'Nicolò', 'Davide', 'Andrea', 'Giorgio', 'Leonardo', 'Ciro', 'Gianluca'],
    last: ['Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'Barella'],
  },
  NED: {
    first: ['Daan', 'Sem', 'Milan', 'Levi', 'Lucas', 'Jesse', 'Thijs', 'Bram', 'Ruben', 'Stefan', 'Virgil', 'Frenkie'],
    last: ['de Jong', 'Jansen', 'de Vries', 'van den Berg', 'Bakker', 'Visser', 'Smit', 'Meijer', 'Mulder', 'de Boer', 'Dekker', 'van Dijk'],
  },
  NGA: {
    first: ['Victor', 'Samuel', 'Wilfred', 'Ahmed', 'Kelechi', 'Alex', 'Moses', 'Joe', 'Emmanuel', 'Chidera', 'Ademola'],
    last: ['Osimhen', 'Ndidi', 'Iwobi', 'Musa', 'Aribo', 'Okonkwo', 'Eze', 'Lookman', 'Onuachu', 'Adeyemi', 'Balogun'],
  },
  SEN: {
    first: ['Sadio', 'Idrissa', 'Kalidou', 'Ismaïla', 'Cheikhou', 'Pape', 'Nampalys', 'Bamba', 'Abdou'],
    last: ['Diallo', 'Gueye', 'Sarr', 'Ndiaye', 'Mendy', 'Cissé', 'Diop', 'Faye', 'Seck', 'Sow'],
  },
  JPN: {
    first: ['Takumi', 'Kaoru', 'Daichi', 'Ritsu', 'Wataru', 'Takehiro', 'Ao', 'Junya', 'Hiroki', 'Kyogo'],
    last: ['Tanaka', 'Suzuki', 'Takahashi', 'Watanabe', 'Ito', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Kato', 'Endo', 'Mitoma'],
  },
};

export function randomName(nat, rng) {
  const n = N[nat] || N.BRA;
  return { first: rng.pick(n.first), last: rng.pick(n.last) };
}

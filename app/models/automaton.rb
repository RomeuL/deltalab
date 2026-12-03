class Automaton < ApplicationRecord
  has_many :states, inverse_of: :automaton
  has_many :alphabet_symbols, inverse_of: :automaton
  has_many :transitions, inverse_of: :automaton

  normalizes :name, with: ->(name) { name.strip }
  validates :name, presence: { message: "Informe o nome do projeto." },
    length: { maximum: 80, message: "O nome pode ter até 80 caracteres." }

  def self.create_binary_example!(owner_token:)
    transaction do
      automaton = create!(name: "Cadeias terminadas em 1", owner_token: owner_token)
      q0 = automaton.states.create!(name: "q₀", initial: true)
      q1 = automaton.states.create!(name: "q₁", final: true)
      zero = automaton.alphabet_symbols.create!(value: "0")
      one = automaton.alphabet_symbols.create!(value: "1")

      [q0, q1].each do |source|
        automaton.transitions.create!(source: source, alphabet_symbol: zero, destination: q0)
        automaton.transitions.create!(source: source, alphabet_symbol: one, destination: q1)
      end

      automaton
    end
  end
end

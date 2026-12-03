class AlphabetSymbol < ApplicationRecord
  belongs_to :automaton, inverse_of: :alphabet_symbols

  normalizes :value, with: ->(value) { value.strip.unicode_normalize }
  validates :value, format: { with: /\A[^\p{Space}ε]\z/, message: "Use um único caractere, como 0, 1 ou a. ε representa a cadeia vazia." },
    uniqueness: { scope: :automaton_id, message: "Esse símbolo já está no alfabeto." }
end

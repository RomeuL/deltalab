class State < ApplicationRecord
  belongs_to :automaton, inverse_of: :states

  normalizes :name, with: ->(name) { name.strip.unicode_normalize }
  validates :name, presence: { message: "Informe o nome do estado." },
    length: { maximum: 24, message: "O nome do estado pode ter até 24 caracteres." },
    uniqueness: { scope: :automaton_id, message: "Já existe um estado com esse nome." }
end

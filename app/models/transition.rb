class Transition < ApplicationRecord
  belongs_to :automaton, inverse_of: :transitions
  belongs_to :source, class_name: "State"
  belongs_to :alphabet_symbol
  belongs_to :destination, class_name: "State"
end

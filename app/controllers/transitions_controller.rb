class TransitionsController < AutomatonEditsController
  def update
    attributes = params.expect(transition: %i[source_id alphabet_symbol_id destination_id])

    save_edit("Tabela de transições atualizada.") do
      source = @automaton.states.find(attributes[:source_id])
      symbol = @automaton.alphabet_symbols.find(attributes[:alphabet_symbol_id])
      transition = @automaton.transitions.find_or_initialize_by(source: source, alphabet_symbol: symbol)

      if attributes[:destination_id].present?
        transition.update!(destination: @automaton.states.find(attributes[:destination_id]))
      elsif transition.persisted?
        transition.destroy!
      end
    end
  end
end

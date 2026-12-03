class AlphabetSymbolsController < AutomatonEditsController
  def create
    save_edit("Símbolo adicionado.") do
      @automaton.alphabet_symbols.create!(params.expect(alphabet_symbol: [:value]))
    end
  end

  def destroy
    save_edit("Símbolo removido.") { @automaton.alphabet_symbols.find(params[:id]).destroy! }
  end
end

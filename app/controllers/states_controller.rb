class StatesController < AutomatonEditsController
  def create
    save_edit("Estado adicionado.") do
      @automaton.states.create!(params.expect(state: [:name]))
    end
  end

  def update
    attributes = params.expect(state: %i[name initial final])

    save_edit("Estado atualizado.") do
      state = @automaton.states.find(params[:id])
      if ActiveModel::Type::Boolean.new.cast(attributes[:initial])
        @automaton.states.where(initial: true).where.not(id: state.id).update_all(initial: false)
      end
      state.update!(attributes)
    end
  end

  def destroy
    save_edit("Estado removido.") { @automaton.states.find(params[:id]).destroy! }
  end
end

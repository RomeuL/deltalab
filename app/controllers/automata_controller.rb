class AutomataController < ApplicationController
  def index
    @automata = session[:owner_token] ? projects.order(updated_at: :desc, id: :desc).to_a : []
  end

  def show
    @automaton = projects.find(params[:id])
    @states = @automaton.states.order(:id).to_a
    @symbols = @automaton.alphabet_symbols.order(:id).to_a
    @transitions = @automaton.transitions.index_by do |transition|
      [transition.source_id, transition.alphabet_symbol_id]
    end
    @initial_state = @states.find(&:initial?)
    @final_states = @states.select(&:final?)
    @missing_count = @states.size * @symbols.size - @transitions.size
  end

  def create
    automaton = projects.new(params.expect(automaton: [:name]))
    if automaton.save
      redirect_to automaton, status: :see_other, notice: "Projeto criado."
    else
      @automata = projects.order(updated_at: :desc, id: :desc)
      flash.now[:alert] = automaton.errors.first.message
      render :index, status: :unprocessable_entity
    end
  end

  def example
    automaton = Automaton.create_binary_example!(owner_token: owner_token)
    redirect_to automaton, status: :see_other, notice: "Exemplo adicionado aos seus projetos."
  end
end

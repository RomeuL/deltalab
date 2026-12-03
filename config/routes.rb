Rails.application.routes.draw do
  get "up", to: "rails/health#show", as: :rails_health_check
  root "automata#index"

  resources :automata, only: %i[index show create] do
    post :example, on: :collection
    resources :states, only: %i[create update destroy]
    resources :alphabet_symbols, only: %i[create destroy]
    resource :transition, only: :update
  end
end

import {ChangeDetectionStrategy, Component, computed, signal} from '@angular/core';
import {FormField, form, FormRoot, required} from '@angular/forms/signals';
import {RouterLink} from '@angular/router';
import {CheckUnsavedData} from '@kovalenko/has-unsaved-data';

interface EditorDraft {
  name: string;
  description: string;
}

@Component({
  selector: 'app-editor-page',
  imports: [FormField, FormRoot, RouterLink],
  templateUrl: './editor-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorPageComponent {
  readonly draft = signal<EditorDraft>({
    name: '',
    description: '',
  });

  readonly editorForm = form(this.draft, path => {
    required(path.name, {message: 'Give the project a name'});
  });

  readonly dirty = computed(() => this.editorForm().dirty());

  readonly saved = signal(false);

  @CheckUnsavedData<EditorPageComponent>(page => ({
    message: page.draft().name
      ? `“${page.draft().name}” has unsaved changes. Leave the editor?`
      : undefined,
  }))
  hasUnsavedData(): boolean {
    return this.editorForm().dirty();
  }

  save(): void {
    this.editorForm().reset();
    this.saved.set(true);
  }
}

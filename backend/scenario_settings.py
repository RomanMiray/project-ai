from typing import Annotated, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field, model_validator

AspectRatio = Literal["1:1", "3:4", "4:3", "9:16", "16:9"]
Option = Annotated[str, Field(min_length=1, max_length=80)]


class InputField(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    key: str = Field(pattern=r"^[a-z][a-z0-9_]{0,47}$")
    label: str = Field(min_length=1, max_length=100)
    required: bool = True


class PhotoField(InputField):
    kind: Literal["photo"] = "photo"
    count: int = Field(default=1, ge=1, le=6)


class ChoiceField(InputField):
    kind: Literal["choice"] = "choice"
    options: list[Option] = Field(min_length=2, max_length=12)

    @model_validator(mode="after")
    def unique_options(self):
        if len(set(self.options)) != len(self.options):
            raise ValueError("Повторяющиеся варианты выбора")
        return self


class Shot(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    label: str = Field(min_length=1, max_length=100)
    prompt: str = Field(default="", max_length=2000)


class ScenarioSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")
    formats: list[AspectRatio] = Field(min_length=1, max_length=5)
    fields: list[Annotated[Union[PhotoField, ChoiceField], Field(discriminator="kind")]] = Field(
        default_factory=list, max_length=12
    )
    shots: list[Shot] = Field(default_factory=list, max_length=8)
    duration: Optional[int] = Field(default=None, ge=1, le=120)

    @model_validator(mode="after")
    def unique_fields_and_formats(self):
        if len({field.key for field in self.fields}) != len(self.fields):
            raise ValueError("Повторяющиеся ключи полей")
        if len(set(self.formats)) != len(self.formats):
            raise ValueError("Повторяющиеся форматы")
        return self
